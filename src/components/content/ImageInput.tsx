import { useEffect, useRef, useState } from 'react'
import { ErrorMessage } from '../ErrorMessage'
import { LoaderMark } from '../Loader'
import { useContent } from './contentContext'
import type { InputProps } from './FieldList'

export function ImageInput({ input, value, onChange }: { input: InputProps; value: string; onChange(value: string): void }) {
  const { view, run } = useContent()
  const [error, setError] = useState<unknown>(null)
  const [isUploading, setIsUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  // Other fields can change before the upload locks the editor: add its result to the latest values.
  const latestChange = useRef<typeof onChange | null>(null)
  useEffect(() => {
    latestChange.current = onChange
    return () => { latestChange.current = null }
  }, [onChange])

  const upload = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setIsUploading(true)
    try {
      const { addedImage } = await run({ type: 'add-image', fileName: file.name, bytes: new Uint8Array(await file.arrayBuffer()) })
      if (addedImage) latestChange.current?.(addedImage)
    } catch (cause) {
      setError(cause)
    } finally {
      setIsUploading(false)
      // The lock removed the focus: give it back once the field is enabled again.
      requestAnimationFrame(() => fileInput.current?.focus())
    }
  }

  return (
    <div className="image-input">
      {value && <ImagePreview address={value} />}
      <div className="form">
        <select {...input} className="input" value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">Nessuna immagine</option>
          {value && !view.images.includes(value) && <option value={value}>{value}</option>}
          {view.images.map((image) => <option key={image} value={image}>{image}</option>)}
        </select>
        <label className="upload">
          <span>{isUploading ? <><LoaderMark />Caricamento...</> : 'Carica un’immagine'}</span>
          <input
            ref={fileInput} type="file" accept="image/avif,image/gif,image/jpeg,image/png,image/svg+xml,image/webp" disabled={isUploading}
            onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = '' }}
          />
        </label>
        {error !== null && <ErrorMessage error={error} />}
      </div>
    </div>
  )
}

function ImagePreview({ address }: { address: string }) {
  const { api, owner, name } = useContent()
  const isExternal = /^https?:/i.test(address)
  const [source, setSource] = useState<{ address: string; url: string } | null>(null)

  useEffect(() => {
    if (isExternal) return
    let url: string | null = null
    let current = true
    api.readAsset(owner, name, address).then(({ bytes, type }) => {
      if (!current) return
      url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }))
      setSource({ address, url })
    }, () => undefined) // The preview is optional: the address remains visible.
    return () => {
      current = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [api, owner, name, address, isExternal])

  const url = isExternal ? address : source?.address === address ? source.url : null
  return url ? <img className="thumbnail" src={url} alt="Anteprima" /> : <span className="thumbnail" />
}
