# Deploy no Easypanel

## Fluxo

1. Commit e push para o GitHub
2. Conectar o repositório no Easypanel
3. Configurar as variáveis de build (ou use o template abaixo)

## Variáveis de build no Easypanel

O app precisa das URLs das APIs do Google Sheets **no momento do build**. No Easypanel, ao criar o App:

1. Vá em **Build** ou **Build Arguments**
2. Adicione estas variáveis (copie os valores do seu `.env`):

| Variável | Valor |
|----------|-------|
| `VITE_SHEET_VENDAS_URL` | `https://script.google.com/macros/s/AKfycbzm5mtDdyAdQVArkWMuHYgL_5jqt1Hb0isFjB2opD-3xeEEHqiNxqOOBAvSnEyxsFaDZw/exec` |
| `VITE_SHEET_PARCELAS_URL` | `https://script.google.com/macros/s/AKfycbxlY6DRYpHLlyZQzmcUIdYBqucwnaTiePaGlQcbFW1tHgdZiIUaJG3lzjlgrm7nO4vk4w/exec` |
| `VITE_SHEET_ATIVIDADE_URL` | `https://script.google.com/macros/s/AKfycbz8NBv6BWFnsjn_w6pp9O5MhV2ThLiRT5zz2p7KEXZlBAFO2yzjE5Fg8_RbP7EwHjvxNQ/exec` |

3. Configure como **Build Arguments** (não variáveis de ambiente de runtime)

## Build local (teste)

```bash
docker build \
  --build-arg VITE_SHEET_VENDAS_URL="https://script.google.com/macros/s/AKfycbzm5mtDdyAdQVArkWMuHYgL_5jqt1Hb0isFjB2opD-3xeEEHqiNxqOOBAvSnEyxsFaDZw/exec" \
  --build-arg VITE_SHEET_PARCELAS_URL="https://script.google.com/macros/s/AKfycbxlY6DRYpHLlyZQzmcUIdYBqucwnaTiePaGlQcbFW1tHgdZiIUaJG3lzjlgrm7nO4vk4w/exec" \
  --build-arg VITE_SHEET_ATIVIDADE_URL="https://script.google.com/macros/s/AKfycbz8NBv6BWFnsjn_w6pp9O5MhV2ThLiRT5zz2p7KEXZlBAFO2yzjE5Fg8_RbP7EwHjvxNQ/exec" \
  -t adesao-pro-dashboard .

docker run -p 8080:80 adesao-pro-dashboard
```

Acesse `http://localhost:8080`.
