FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y curl ca-certificates && rm -rf /var/lib/apt/lists/*

RUN curl -L https://github.com -o /usr/local/bin/mediaflow-proxy-light \
    && chmod +x /usr/local/bin/mediaflow-proxy-light

RUN curl -L https://github.com -o /usr/local/bin/cloudflared \
    && chmod +x /usr/local/bin/cloudflared

RUN printf '#!/bin/sh\nmediaflow-proxy-light &\ncloudflared tunnel --no-autoupdate run --token "$TUNNEL_TOKEN"\n' > /start.sh \
    && chmod +x /start.sh

EXPOSE 8888
CMD ["/start.sh"]
