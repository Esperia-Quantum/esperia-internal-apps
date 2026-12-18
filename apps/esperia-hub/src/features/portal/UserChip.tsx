import { useState } from 'react';

/** Avatar, name and role of the signed-in person, for the launcher header. */
export function UserChip({
  name,
  subtitle,
  photoUrl,
}: {
  name: string;
  subtitle: string;
  photoUrl: string | null;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = photoUrl && !photoFailed;

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {showPhoto ? (
        <img
          src={photoUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="size-9 shrink-0 rounded-full object-cover"
          onError={() => setPhotoFailed(true)}
        />
      ) : (
        <span
          aria-hidden
          className="bg-muted border-border grid size-9 shrink-0 place-items-center rounded-full border text-sm font-semibold"
        >
          {name.charAt(0).toUpperCase()}
        </span>
      )}
      <div className="hidden min-w-0 leading-tight sm:block">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="text-muted-foreground truncate text-xs">{subtitle}</p>
      </div>
      <span className="sr-only sm:hidden">
        Signed in as {name}, {subtitle}
      </span>
    </div>
  );
}
