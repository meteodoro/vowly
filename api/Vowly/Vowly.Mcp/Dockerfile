FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY api/Vowly/Vowly.Mcp/Vowly.Mcp.csproj api/Vowly/Vowly.Mcp/
RUN dotnet restore api/Vowly/Vowly.Mcp/Vowly.Mcp.csproj
COPY api/Vowly/Vowly.Mcp/ api/Vowly/Vowly.Mcp/
RUN dotnet publish api/Vowly/Vowly.Mcp/Vowly.Mcp.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
CMD ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} dotnet Vowly.Mcp.dll"]