import { useEffect, useState, type ImgHTMLAttributes } from 'react';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { blob: Blob };

/** An <img> for a Blob; the object URL is revoked when the blob changes or on unmount. */
export function BlobImage({ blob, alt, ...rest }: Props) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    // Syncing with an external resource: the URL must be created and revoked with the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url ? <img src={url} alt={alt} {...rest} /> : null;
}
