export function salvarArquivo(blob:Blob, nome:string, janela:Window|null = null):void {
  if (!blob.size) { janela?.close(); throw new Error('Arquivo vazio.'); }
  const url = URL.createObjectURL(blob);
  if (janela && !janela.closed) janela.location.href = url;
  else {
    const link = document.createElement('a');
    link.href = url; link.download = nome;
    document.body.appendChild(link); link.click(); link.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
