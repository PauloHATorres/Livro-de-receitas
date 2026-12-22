import { useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronRight,
  Download,
  Palette,
  Pencil,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  THEME_OPTIONS,
  type Collection,
  type OwnerProfile,
  type Recipe,
  type ThemeId,
} from "../types";
import { OwnerAvatar } from "./OwnerAvatar";
import { CollectionIcon } from "./Icons";
import { compressImageToDataUrl } from "../utils/imageUtils";
import { ConfirmDialog } from "./ConfirmDialog";

interface ProfileViewProps {
  profile: OwnerProfile;
  recipes: Recipe[];
  collections: Collection[];
  activeTheme: ThemeId;
  onOpenThemePicker: (el: HTMLElement | null) => void;
  onUpdateProfile: (profile: OwnerProfile) => void;
  onOpenCollection: (collectionId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<void>;
  onResetSamples: () => void;
}

export function ProfileView({
  profile,
  recipes,
  collections,
  activeTheme,
  onOpenThemePicker,
  onUpdateProfile,
  onOpenCollection,
  onExportBackup,
  onImportBackup,
  onResetSamples,
}: ProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftTagline, setDraftTagline] = useState(profile.tagline);
  const [feedback, setFeedback] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const favoriteCount = recipes.filter((r) => r.isFavorite).length;
  const currentTheme =
    THEME_OPTIONS.find((t) => t.id === activeTheme) || THEME_OPTIONS[0];

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(""), 3200);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      name: draftName.trim() || "Mamãe",
      tagline: draftTagline.trim() || "Guardando nossas receitas de família",
    });
    setEditing(false);
    notify("Perfil atualizado.");
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 480, 0.85);
      onUpdateProfile({ ...profile, avatarUrl: dataUrl });
      notify("Foto de perfil atualizada.");
    } catch {
      notify("Não foi possível carregar essa imagem.");
    } finally {
      e.target.value = "";
    }
  };

  const handleBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onImportBackup(file);
      notify("Backup importado com sucesso.");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Não foi possível importar o arquivo."
      );
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Editorial Profile Hero */}
      <section className="flex flex-col items-center text-center pt-2 sm:pt-4">
        <div className="relative">
          <OwnerAvatar name={profile.name} avatarUrl={profile.avatarUrl} size="lg" />
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            aria-label="Alterar foto do perfil"
            className="absolute bottom-0 right-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-accent hover:bg-accent-hover active:scale-90 text-accent-fg flex items-center justify-center border-2 border-canvas shadow-lg cursor-pointer transition-all"
          >
            <Camera className="w-4 h-4" />
          </button>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="sr-only"
          />
        </div>

        <h1 className="font-display text-4xl sm:text-[2.6rem] font-bold text-ink mt-5 leading-tight">
          {profile.name}{" "}
          <span aria-hidden="true" className="text-accent-text">
            ♡
          </span>
        </h1>
        <p className="text-[15px] text-ink-soft mt-1.5 max-w-sm">
          {profile.tagline}
        </p>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDraftName(profile.name);
              setDraftTagline(profile.tagline);
              setEditing((prev) => !prev);
            }}
            className="min-h-[42px] px-4 rounded-full bg-surface hover:bg-surface-hi border border-line text-ink text-sm font-medium inline-flex items-center gap-2 cursor-pointer theme-card-shadow"
          >
            <Pencil className="w-3.5 h-3.5 text-accent-text" />
            <span>Editar perfil</span>
          </button>
          {profile.avatarUrl && (
            <button
              type="button"
              onClick={() => {
                onUpdateProfile({ ...profile, avatarUrl: "" });
                notify("Foto removida.");
              }}
              className="min-h-[42px] px-4 rounded-full bg-surface hover:bg-surface-hi border border-line text-ink-soft hover:text-ink text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer theme-card-shadow"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remover foto</span>
            </button>
          )}
        </div>

        {feedback && (
          <p
            role="status"
            className="mt-3 text-sm font-medium text-accent-text inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{feedback}</span>
          </p>
        )}

        {/* Stats row */}
        <div className="mt-6 w-full max-w-lg grid grid-cols-3 divide-x divide-line rounded-[22px] bg-surface border border-line py-4 theme-card-shadow">
          <div>
            <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {recipes.length}
            </p>
            <p className="text-[11.5px] text-ink-soft mt-0.5">Receitas</p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {favoriteCount}
            </p>
            <p className="text-[11.5px] text-ink-soft mt-0.5">Favoritas</p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {collections.length}
            </p>
            <p className="text-[11.5px] text-ink-soft mt-0.5">Coleções</p>
          </div>
        </div>
      </section>

      {/* Inline edit profile form */}
      {editing && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg mx-auto rounded-[26px] bg-surface border border-accent/40 p-6 space-y-4 theme-card-shadow"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-ink">
              Editar perfil do livro
            </h2>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Fechar edição de perfil"
              className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-ink-soft hover:text-ink cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div>
            <label
              htmlFor="profile-name"
              className="block text-sm text-ink-soft mb-1.5"
            >
              Dona(o) do livro
            </label>
            <input
              id="profile-name"
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              className="w-full h-12 px-4 rounded-2xl bg-canvas border border-line text-ink focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label
              htmlFor="profile-tagline"
              className="block text-sm text-ink-soft mb-1.5"
            >
              Frase de apresentação
            </label>
            <input
              id="profile-tagline"
              type="text"
              value={draftTagline}
              onChange={(e) => setDraftTagline(e.target.value)}
              className="w-full h-12 px-4 rounded-2xl bg-canvas border border-line text-ink focus:outline-none focus:border-accent"
            />
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[44px] px-5 rounded-full bg-surface-hi text-ink text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-full bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer"
            >
              Salvar perfil
            </button>
          </div>
        </form>
      )}

      {/* Two-column on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Minhas Coleções */}
        <section>
          <h2 className="font-display text-2xl font-bold text-ink mb-4">
            Minhas Coleções
          </h2>
          <div className="divide-y divide-line rounded-[26px] bg-surface border border-line overflow-hidden theme-card-shadow">
            {collections.map((col) => {
              const count = recipes.filter((r) =>
                r.collectionIds.includes(col.id)
              ).length;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onOpenCollection(col.id)}
                  className="w-full min-h-[68px] px-5 py-3 flex items-center gap-4 text-left hover:bg-surface-hi/60 transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-[14px] bg-surface-hi text-accent-text flex items-center justify-center shrink-0">
                    <CollectionIcon icon={col.icon} className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[15px] text-ink truncate">
                      {col.name}
                    </p>
                    <p className="text-xs text-ink-soft tabular-nums">
                      {count} {count === 1 ? "receita" : "receitas"}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-ink-muted shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Aparência, Cópia e Organização */}
        <section>
          <h2 className="font-display text-2xl font-bold text-ink mb-4">
            Aparência e Cópia
          </h2>
          <div className="divide-y divide-line rounded-[26px] bg-surface border border-line overflow-hidden theme-card-shadow">
            <button
              type="button"
              onClick={(e) => onOpenThemePicker(e.currentTarget)}
              className="w-full min-h-[68px] px-5 py-3 flex items-center gap-4 text-left hover:bg-surface-hi/60 transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-[14px] bg-surface-hi text-accent-text flex items-center justify-center shrink-0">
                <Palette className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[15px] text-ink">
                  Paleta de cores
                </p>
                <p className="text-xs text-ink-soft truncate">
                  {currentTheme.name}
                </p>
              </div>
              <div className="flex items-center -space-x-1.5 shrink-0" aria-hidden="true">
                {currentTheme.swatches.map((hex, i) => (
                  <span
                    key={hex}
                    className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: hex, zIndex: 3 - i }}
                  />
                ))}
              </div>
              <ChevronRight className="w-5 h-5 text-ink-muted shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onExportBackup();
                notify("Backup baixado em JSON.");
              }}
              className="w-full min-h-[68px] px-5 py-3 flex items-center gap-4 text-left hover:bg-surface-hi/60 transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-[14px] bg-surface-hi text-accent-text flex items-center justify-center shrink-0">
                <Download className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[15px] text-ink">
                  Exportar receitas
                </p>
                <p className="text-xs text-ink-soft">
                  Salvar uma cópia completa em arquivo JSON
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-ink-muted shrink-0" />
            </button>

          </div>

          <p className="mt-4 text-xs leading-relaxed text-ink-muted px-2">
            Receitas e fotos são lidas do livro online. Perfil, tema, coleções e marcações ficam neste navegador.
          </p>
        </section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Restaurar receitas iniciais?"
        description="As receitas e coleções atuais serão substituídas pelo conjunto de exemplo. Se quiser guardar o que você cadastrou, exporte um backup antes."
        confirmLabel="Restaurar"
        destructive
        onConfirm={() => {
          onResetSamples();
          setConfirmReset(false);
          notify("Receitas iniciais restauradas.");
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
