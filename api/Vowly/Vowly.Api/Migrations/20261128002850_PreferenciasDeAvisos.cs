using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Vowly.Api.Migrations
{
    /// <inheritdoc />
    public partial class PreferenciasDeAvisos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "AvisarCompromissos",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "AvisarParcelas",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "AvisarTarefas",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AvisarCompromissos",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "AvisarParcelas",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "AvisarTarefas",
                table: "AspNetUsers");
        }
    }
}
