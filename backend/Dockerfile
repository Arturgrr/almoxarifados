FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api \
 && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/tern github.com/jackc/tern/v2

FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata \
 && adduser -D -H -u 10001 app
WORKDIR /app
COPY --from=build /out/api /out/tern /usr/local/bin/
COPY internal/database/migrations ./migrations
COPY docker-entrypoint.sh /usr/local/bin/
ENV TZ=America/Sao_Paulo PORT=3000
USER app
EXPOSE 3000
ENTRYPOINT ["docker-entrypoint.sh"]
