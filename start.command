#!/bin/zsh
# Nhấp đúp để chơi. Đóng cửa sổ Terminal này để tắt.
# Điện thoại cùng Wi-Fi mở được bằng địa chỉ in ra bên dưới.
cd "$(dirname "$0")" || exit 1
PORT=8190
while nc -z 127.0.0.1 $PORT 2>/dev/null; do PORT=$((PORT + 1)); done
(sleep 1; open "http://localhost:$PORT/") &
IP=$(ipconfig getifaddr en0 || ipconfig getifaddr en1)
echo "Máy này:    http://localhost:$PORT/"
[ -n "$IP" ] && echo "Điện thoại: http://$IP:$PORT/  (cùng mạng Wi-Fi)"
exec python3 -m http.server $PORT --bind 0.0.0.0
