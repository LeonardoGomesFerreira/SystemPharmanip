import { useState } from "react";
import { useDropzone } from "react-dropzone";
import Cropper, { type Area } from "react-easy-crop";
import { Dialog } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Camera, Check, ImagePlus, Minus, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

const TAMANHO_FINAL = 320;
const MAXIMO_BYTES = 5 * 1024 * 1024;

function lerArquivo(arquivo: File) {
  return new Promise<string>((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}

/** Recorta a área escolhida e gera uma imagem leve (320×320, WEBP) para guardar no banco */
async function cortarImagem(src: string, area: Area) {
  const imagem = new Image();
  imagem.src = src;
  await imagem.decode();
  const canvas = document.createElement("canvas");
  canvas.width = TAMANHO_FINAL;
  canvas.height = TAMANHO_FINAL;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagem, area.x, area.y, area.width, area.height, 0, 0, TAMANHO_FINAL, TAMANHO_FINAL);
  return canvas.toDataURL("image/webp", 0.9);
}

interface LogoFarmaciaProps {
  valor: string;
  aoMudar: (dataUrl: string) => void;
}

/** Logo da farmácia: arrastar ou clicar, recortar e pronto */
export default function LogoFarmacia({ valor, aoMudar }: LogoFarmaciaProps) {
  const [original, setOriginal] = useState<string | null>(null);
  const [corte, setCorte] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [aplicando, setAplicando] = useState(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/png": [], "image/jpeg": [], "image/webp": [] },
    maxFiles: 1,
    maxSize: MAXIMO_BYTES,
    multiple: false,
    onDropAccepted: async ([arquivo]) => {
      setCorte({ x: 0, y: 0 });
      setZoom(1);
      setOriginal(await lerArquivo(arquivo));
    },
    onDropRejected: () => toast.error("Imagem não aceita", { description: "Use PNG, JPG ou WEBP de até 5 MB." }),
  });

  async function aplicar() {
    if (!original || !area) return;
    setAplicando(true);
    try {
      aoMudar(await cortarImagem(original, area));
      setOriginal(null);
      toast.success("Logo atualizada", { description: "Lembre de salvar as alterações." });
    } catch {
      toast.error("Não foi possível usar esta imagem.");
    } finally {
      setAplicando(false);
    }
  }

  return (
    <>
      <div className="relative shrink-0">
        <div
          {...getRootProps()}
          title="Clique ou arraste uma imagem"
          className={cn(
            "group relative flex size-20 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border bg-white/5 outline-none transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] baixo:size-16",
            isDragActive
              ? "border-teal-300 ring-4 ring-teal-400/25"
              : valor
                ? "border-white/15"
                : "border-dashed border-white/20 hover:border-teal-300/60",
          )}
        >
          <input {...getInputProps()} />
          {valor ? (
            <img src={valor} alt="Logo da farmácia" className="size-full object-cover" draggable={false} />
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-500 transition-colors group-hover:text-teal-300">
              <ImagePlus className="size-6" />
              <span className="text-[10px] font-semibold tracking-wide uppercase">Logo</span>
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 opacity-0 backdrop-blur-[2px] transition-opacity group-hover:opacity-100">
            <Camera className="size-5 text-white" />
          </div>
        </div>

        <AnimatePresence>
          {valor && (
            <motion.button
              type="button"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              onClick={() => aoMudar("")}
              title="Remover logo"
              className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full border border-white/15 bg-slate-900 text-slate-400 shadow-lg transition-colors hover:border-rose-400/50 hover:text-rose-300"
            >
              <Trash2 className="size-3" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <Dialog.Root open={original !== null} onOpenChange={(aberto) => !aberto && setOriginal(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,480px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/10 bg-slate-900/95 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-semibold text-white">Ajustar logo</Dialog.Title>
                <Dialog.Description className="mt-0.5 text-sm text-slate-400">
                  Arraste para posicionar e use o zoom para enquadrar.
                </Dialog.Description>
              </div>
              <Dialog.Close className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white">
                <X className="size-4.5" />
              </Dialog.Close>
            </div>

            <div className="relative h-72 overflow-hidden rounded-2xl bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-size-[20px_20px] baixo:h-60">
              {original && (
                <Cropper
                  image={original}
                  crop={corte}
                  zoom={zoom}
                  aspect={1}
                  minZoom={1}
                  maxZoom={4}
                  showGrid={false}
                  onCropChange={setCorte}
                  onZoomChange={setZoom}
                  onCropComplete={(_, pixels) => setArea(pixels)}
                  classes={{ cropAreaClassName: "rounded-2xl border-2! border-teal-300/80!" }}
                />
              )}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, z - 0.25))}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <Minus className="size-4" />
              </button>
              <input
                type="range"
                min={1}
                max={4}
                step={0.01}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Zoom"
                className="h-1.5 flex-1 cursor-pointer accent-teal-400"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <Plus className="size-4" />
              </button>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Dialog.Close className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10">
                Cancelar
              </Dialog.Close>
              <button
                type="button"
                onClick={() => void aplicar()}
                disabled={aplicando || !area}
                className="flex items-center gap-2 rounded-xl bg-linear-to-r from-teal-400 to-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/25 transition active:scale-[0.98] disabled:opacity-60"
              >
                <Check className="size-4" />
                Usar esta logo
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
