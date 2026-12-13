#!/bin/bash
# Sincroniza o app (teste-cache.html) com a pasta que vai pro Netlify.
# Depois é só arrastar a pasta "deploy" em https://app.netlify.com/drop
# (ou "choose a folder" dentro do projeto) — não precisa gerar zip.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

cp teste-cache.html deploy/index.html
echo "OK: teste-cache.html -> deploy/index.html  ($(wc -c < deploy/index.html) bytes)"

# A pasta publicada deve conter apenas estes itens (config.js não vai pro git)
ESPERADOS="config.js data index.html leaflet.css leaflet.min.js vendor.min.js"
EXTRA=""
for item in deploy/*; do
  nome="$(basename "$item")"
  case " $ESPERADOS " in
    *" $nome "*) ;;
    *) EXTRA="$EXTRA $nome" ;;
  esac
done
if [ -n "$EXTRA" ]; then
  echo ""
  echo "⚠️  Arquivos que NÃO deveriam estar em deploy/:$EXTRA"
  echo "    Mova para ../_backups/ antes de publicar (a pasta inteira é enviada)."
  exit 1
fi

echo "Pasta limpa ✔  Conteúdo: $(ls deploy | tr '\n' ' ')"
echo ""
echo "Agora arraste a pasta no Netlify:"
echo "  https://app.netlify.com/drop"
