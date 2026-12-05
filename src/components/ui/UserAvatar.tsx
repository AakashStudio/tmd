"use client";

import React, { useState, useEffect } from "react";
import { User } from "lucide-react";

interface UserAvatarProps {
  src?: string | null;
  alt?: string;
  className?: string;
  iconClassName?: string;
}

/**
 * Displays a user profile photo with an automatic default User silhouette icon
 * whenever no photo URL is provided or the image fails to load.
 */
export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  alt = "User",
  className = "w-full h-full object-cover",
  iconClassName = "w-1/2 h-1/2 text-zinc-400",
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex items-center justify-center bg-zinc-900 text-zinc-400"
        aria-label={alt}
      >
        <User className={iconClassName} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
};
