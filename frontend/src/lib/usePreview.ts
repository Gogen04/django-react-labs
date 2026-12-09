import { useEffect, useMemo } from 'react'

export function usePreview(image: File | undefined) {
  const preview = useMemo(() => image ? URL.createObjectURL(image) : undefined, [image])
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])
  return preview
}
