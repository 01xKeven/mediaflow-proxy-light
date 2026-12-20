FROM ghcr.io/mhdzumair/mediaflow-proxy-light:latest AS mediaflow
FROM cloudflare/cloudflared:latest AS cf

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*

COPY --from=mediaflow /usr/local/bin/mediaflow-proxy-light /usr/local/bin/mediaflow-proxy-light
COPY --from=cf /usr/local/bin/cloudflared /usr/local/bin/cloudflared

RUN printf '#!/bin/sh\nmediaflow-proxy-light &\ncloudflared tunnel --no-autoupdate run --token "$TUNNEL_TOKEN"\n' > /start.sh \
    && chmod +x /start.sh

EXPOSE 8888
CMD ["/start.sh"]
