using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Vowly.Api.Migrations
{
    /// <inheritdoc />
    public partial class AdicionarLocalNomeAoCasamento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "LocalNome",
                table: "Casamentos",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LocalNome",
                table: "Casamentos");
        }
    }
}
