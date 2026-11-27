FROM golang:1.27.3-alpine3.24 AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY main.go ./
COPY internal ./internal
COPY migrations ./migrations
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/codeswot .

FROM alpine:3.24.4
RUN apk add --no-cache ca-certificates tzdata \
    && adduser -D -H -u 10001 codeswot \
    && mkdir -p /pb/pb_data \
    && chown codeswot /pb/pb_data
COPY --from=build /out/codeswot /usr/local/bin/codeswot
USER codeswot
WORKDIR /pb
VOLUME /pb/pb_data
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8090/api/health || exit 1
CMD ["codeswot", "serve", "--http=0.0.0.0:8090", "--dir=/pb/pb_data", "--encryptionEnv=PB_ENCRYPTION_KEY"]
