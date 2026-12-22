import { useState } from "react";

interface OwnerAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: "sm" | "lg";
}

export function OwnerAvatar({ name, avatarUrl, size = "sm" }: OwnerAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const initial = (name.trim().charAt(0) || "M").toUpperCase();

  const dimensions =
    size === "lg"
      ? "w-28 h-28 sm:w-32 sm:h-32 text-5xl"
      : "w-14 h-14 sm:w-16 sm:h-16 text-2xl";

  const ringClass = size === "lg" ? "p-1 owner-ring" : "p-0.5 owner-ring";

  const showPhoto = Boolean(avatarUrl && !imgError);

  return (
    <div
      className={`${dimensions} ${ringClass} rounded-full shrink-0 theme-card-shadow`}
    >
      <div className="w-full h-full rounded-full overflow-hidden bg-surface-hi flex items-center justify-center">
        {showPhoto ? (
          <img
            src={avatarUrl}
            alt={`Foto de ${name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover scale-[1.08]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-display font-semibold text-ink select-none leading-none"
          >
            {initial}
          </span>
        )}
      </div>
    </div>
  );
}
