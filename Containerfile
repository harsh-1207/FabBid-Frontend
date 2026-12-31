FROM docker.io/library/nginx:stable-alpine
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
ENV NGINX_ENVSUBST_FILTER=^(NGINX_LOCAL_RESOLVERS|GATEWAY_URL)$
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY dist/fabbid/browser/ /usr/share/nginx/html/
EXPOSE 80
