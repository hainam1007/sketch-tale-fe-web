import { useCallback } from "react";

export default function LocalImagePreview({ file, alt, className }) {
  const attach = useCallback((image) => {
    const url = URL.createObjectURL(file);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={attach} className={className} alt={alt} />;
}
