import { ImgHTMLAttributes, useState } from "react";
import { smallImage } from "@/lib/imageUtils";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src?: string | null; size?: 480 | 1000 };

/** Shop picture in its small, fast version; falls back to the full one when there is no small version. */
export default function Picture({ src, size = 480, alt = "", ...rest }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src) return null;
  const small = smallImage(src, size);
  return <img src={failed === src ? src : small} alt={alt} decoding="async" {...rest} onError={() => small !== src && setFailed(src)} />;
}
