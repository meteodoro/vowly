using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Vowly.Api.Migrations
{
    /// <inheritdoc />
    public partial class FornecedoresETarefas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "Titulo",
                table: "Tarefas",
                type: "character varying(120)",
                maxLength: 120,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AddColumn<string>(
                name: "Etapa",
                table: "Tarefas",
                type: "character varying(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Responsavel",
                table: "Tarefas",
                type: "character varying(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Servico",
                table: "Fornecedores",
                type: "character varying(60)",
                maxLength: 60,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "Nome",
                table: "Fornecedores",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AddColumn<string>(
                name: "CondicoesPagamento",
                table: "Fornecedores",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Contato",
                table: "Fornecedores",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<List<string>>(
                name: "Contras",
                table: "Fornecedores",
                type: "text[]",
                nullable: false);

            migrationBuilder.AddColumn<List<string>>(
                name: "Pros",
                table: "Fornecedores",
                type: "text[]",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "Fornecedores",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Cotando");

            migrationBuilder.AddColumn<decimal>(
                name: "ValorOrcado",
                table: "Fornecedores",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Etapa",
                table: "Tarefas");

            migrationBuilder.DropColumn(
                name: "Responsavel",
                table: "Tarefas");

            migrationBuilder.DropColumn(
                name: "CondicoesPagamento",
                table: "Fornecedores");

            migrationBuilder.DropColumn(
                name: "Contato",
                table: "Fornecedores");

            migrationBuilder.DropColumn(
                name: "Contras",
                table: "Fornecedores");

            migrationBuilder.DropColumn(
                name: "Pros",
                table: "Fornecedores");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "Fornecedores");

            migrationBuilder.DropColumn(
                name: "ValorOrcado",
                table: "Fornecedores");

            migrationBuilder.AlterColumn<string>(
                name: "Titulo",
                table: "Tarefas",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(120)",
                oldMaxLength: 120);

            migrationBuilder.AlterColumn<string>(
                name: "Servico",
                table: "Fornecedores",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(60)",
                oldMaxLength: 60);

            migrationBuilder.AlterColumn<string>(
                name: "Nome",
                table: "Fornecedores",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100);
        }
    }
}
