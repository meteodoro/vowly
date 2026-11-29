FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY api/Vowly/Vowly.Api/Vowly.Api.csproj api/Vowly/Vowly.Api/
RUN dotnet restore api/Vowly/Vowly.Api/Vowly.Api.csproj
COPY api/Vowly/Vowly.Api/ api/Vowly/Vowly.Api/
RUN dotnet publish api/Vowly/Vowly.Api/Vowly.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
# A Render informa a porta pela variável PORT (padrão 10000)
CMD ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} dotnet Vowly.Api.dll"]