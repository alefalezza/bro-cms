/** Encrypts a value that only GitHub can read, with the public key of the repository in base64. */
export async function encryptSecret(value: string, publicKey: string): Promise<string> {
  // Large and seldom needed.
  const { default: sodium } = await import('libsodium-wrappers')
  await sodium.ready
  const key = sodium.from_base64(publicKey, sodium.base64_variants.ORIGINAL)
  return sodium.to_base64(sodium.crypto_box_seal(value, key), sodium.base64_variants.ORIGINAL)
}
