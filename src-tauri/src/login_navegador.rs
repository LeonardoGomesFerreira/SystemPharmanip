//! Login com Google/Facebook pelo navegador do computador.
//!
//! A janela do Tauri não abre popups, então:
//!  1. O app sobe um mini servidor só neste computador (127.0.0.1, porta aleatória)
//!  2. Abre o navegador em http://localhost:PORTA/entrar?codigo=XXXX
//!  3. A página faz o login no Google/Facebook e devolve o token para o servidor
//!  4. O app recebe o token pelo evento "login-navegador" e entra no Firebase
//! O servidor aceita só quem tem o código secreto e se desliga sozinho no fim (ou em 10 minutos).

use std::collections::hash_map::RandomState;
use std::hash::{BuildHasher, Hasher};
use std::io::{ErrorKind, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use tauri::{AppHandle, Emitter, Manager, State};

const PAGINA: &str = include_str!("login_navegador.html");
const LOGO: &[u8] = include_bytes!("login_logo.png");
const FUNDO: &[u8] = include_bytes!("login_fundo.jpg");
const TEMPO_MAXIMO: Duration = Duration::from_secs(600);

#[derive(Default)]
pub struct LoginNavegadorEstado {
    parar: Mutex<Option<Arc<AtomicBool>>>,
}

#[derive(serde::Serialize)]
pub struct InicioLogin {
    porta: u16,
    codigo: String,
}

#[derive(serde::Serialize, Clone)]
struct EventoLogin {
    codigo: String,
    tipo: String,
    dados: Option<String>,
}

fn gerar_codigo() -> String {
    let agora = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let mut codigo = String::new();
    for i in 0..2u64 {
        let mut h = RandomState::new().build_hasher();
        h.write_u128(agora);
        h.write_u64(i);
        codigo.push_str(&format!("{:016x}", h.finish()));
    }
    codigo
}

fn parar_anterior(estado: &LoginNavegadorEstado) {
    if let Ok(mut atual) = estado.parar.lock() {
        if let Some(sinal) = atual.take() {
            sinal.store(true, Ordering::SeqCst);
        }
    }
}

#[tauri::command]
pub fn iniciar_login_navegador(
    app: AppHandle,
    estado: State<'_, LoginNavegadorEstado>,
    provedor: String,
    config: String,
) -> Result<InicioLogin, String> {
    if provedor != "google" && provedor != "facebook" {
        return Err("Provedor de login inválido.".into());
    }

    parar_anterior(&estado);

    let servidor = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    servidor.set_nonblocking(true).map_err(|e| e.to_string())?;
    let porta = servidor.local_addr().map_err(|e| e.to_string())?.port();
    let codigo = gerar_codigo();

    let sinal = Arc::new(AtomicBool::new(false));
    if let Ok(mut atual) = estado.parar.lock() {
        *atual = Some(sinal.clone());
    }

    let pagina = PAGINA
        .replace("__CONFIG__", &config.replace("</", "<\\/"))
        .replace("__PROVEDOR__", &provedor)
        .replace("__CODIGO__", &codigo);

    let codigo_servidor = codigo.clone();
    std::thread::spawn(move || servir(app, servidor, sinal, pagina, codigo_servidor));

    Ok(InicioLogin { porta, codigo })
}

#[tauri::command]
pub fn cancelar_login_navegador(estado: State<'_, LoginNavegadorEstado>) {
    parar_anterior(&estado);
}

fn servir(
    app: AppHandle,
    servidor: TcpListener,
    sinal: Arc<AtomicBool>,
    pagina: String,
    codigo: String,
) {
    let inicio = Instant::now();
    while !sinal.load(Ordering::SeqCst) && inicio.elapsed() < TEMPO_MAXIMO {
        match servidor.accept() {
            Ok((conexao, _)) => {
                if atender(&app, conexao, &pagina, &codigo) {
                    break;
                }
            }
            Err(ref e) if e.kind() == ErrorKind::WouldBlock => {
                std::thread::sleep(Duration::from_millis(80))
            }
            Err(_) => break,
        }
    }
}

fn achar(dados: &[u8], alvo: &[u8]) -> Option<usize> {
    dados.windows(alvo.len()).position(|janela| janela == alvo)
}

fn responder(conexao: &mut TcpStream, status: &str, tipo: &str, corpo: &[u8]) {
    let cabecalho = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {tipo}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
        corpo.len()
    );
    let _ = conexao.write_all(cabecalho.as_bytes());
    let _ = conexao.write_all(corpo);
    let _ = conexao.flush();
}

fn trazer_app_para_frente(app: &AppHandle) {
    if let Some(janela) = app.get_webview_window("main") {
        let _ = janela.unminimize();
        let _ = janela.show();
        let _ = janela.set_focus();
    }
}

/// Atende uma requisição. Retorna true quando o login terminou (sucesso ou cancelado).
fn atender(app: &AppHandle, mut conexao: TcpStream, pagina: &str, codigo: &str) -> bool {
    let _ = conexao.set_nonblocking(false);
    let _ = conexao.set_read_timeout(Some(Duration::from_secs(5)));

    let mut dados = Vec::new();
    let mut pedaco = [0u8; 4096];
    let fim_cabecalho = loop {
        match conexao.read(&mut pedaco) {
            Ok(0) | Err(_) => return false,
            Ok(n) => dados.extend_from_slice(&pedaco[..n]),
        }
        if let Some(pos) = achar(&dados, b"\r\n\r\n") {
            break pos + 4;
        }
        if dados.len() > 64 * 1024 {
            return false;
        }
    };

    let cabecalho = String::from_utf8_lossy(&dados[..fim_cabecalho]).to_string();
    let primeira = cabecalho.lines().next().unwrap_or("");
    let mut partes = primeira.split_whitespace();
    let metodo = partes.next().unwrap_or("");
    let alvo = partes.next().unwrap_or("");

    let tamanho = cabecalho
        .lines()
        .find_map(|linha| {
            let (chave, valor) = linha.split_once(':')?;
            if chave.trim().eq_ignore_ascii_case("content-length") {
                valor.trim().parse::<usize>().ok()
            } else {
                None
            }
        })
        .unwrap_or(0)
        .min(256 * 1024);

    let mut corpo = dados[fim_cabecalho..].to_vec();
    while corpo.len() < tamanho {
        match conexao.read(&mut pedaco) {
            Ok(0) | Err(_) => break,
            Ok(n) => corpo.extend_from_slice(&pedaco[..n]),
        }
    }

    let (caminho, consulta) = alvo.split_once('?').unwrap_or((alvo, ""));
    let esperado = format!("codigo={codigo}");
    let codigo_certo = consulta.split('&').any(|p| p == esperado);

    match (metodo, caminho) {
        ("GET", "/entrar") if codigo_certo => {
            responder(
                &mut conexao,
                "200 OK",
                "text/html; charset=utf-8",
                pagina.as_bytes(),
            );
            false
        }
        ("GET", "/logo.png") => {
            responder(&mut conexao, "200 OK", "image/png", LOGO);
            false
        }
        ("GET", "/fundo.jpg") => {
            responder(&mut conexao, "200 OK", "image/jpeg", FUNDO);
            false
        }
        ("POST", "/retorno") if codigo_certo => {
            responder(&mut conexao, "200 OK", "application/json", b"{\"ok\":true}");
            let _ = app.emit(
                "login-navegador",
                EventoLogin {
                    codigo: codigo.to_string(),
                    tipo: "sucesso".into(),
                    dados: Some(String::from_utf8_lossy(&corpo).to_string()),
                },
            );
            trazer_app_para_frente(app);
            true
        }
        ("POST", "/cancelar") if codigo_certo => {
            responder(&mut conexao, "200 OK", "application/json", b"{\"ok\":true}");
            let _ = app.emit(
                "login-navegador",
                EventoLogin {
                    codigo: codigo.to_string(),
                    tipo: "cancelado".into(),
                    dados: None,
                },
            );
            trazer_app_para_frente(app);
            true
        }
        _ => {
            responder(
                &mut conexao,
                "404 Not Found",
                "text/plain; charset=utf-8",
                b"Pagina nao encontrada",
            );
            false
        }
    }
}
