# Etapa 1: compila o Angular
FROM node:24-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# Etapa 2: publica o Gateway
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY api/Vowly/Vowly.Gateway/Vowly.Gateway.csproj api/Vowly/Vowly.Gateway/
RUN dotnet restore api/Vowly/Vowly.Gateway/Vowly.Gateway.csproj
COPY api/Vowly/Vowly.Gateway/ api/Vowly/Vowly.Gateway/
RUN dotnet publish api/Vowly/Vowly.Gateway/Vowly.Gateway.csproj -c Release -o /app/publish --no-restore

# Etapa 3: junta tudo
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
COPY --from=web /web/dist/web/browser ./wwwroot
CMD ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} dotnet Vowly.Gateway.dll"]