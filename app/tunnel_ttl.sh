sleep 86400
kill -9 $(ps aux | grep "ssh.*localhost.run" | grep -v grep | awk '{print $1}') 2>/dev/null
