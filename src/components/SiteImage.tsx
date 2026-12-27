import Image from 'next/image';
import type { Media } from '@/domain/editorial';

export function SiteImage({ image, sizes, priority = false }: { image: Media; sizes: string; priority?: boolean }) {
  return (
    <Image
      src={image.src}
      alt={image.alt}
      fill
      sizes={sizes}
      preload={priority}
      unoptimized={!image.src.startsWith('/')}
    />
  );
}
