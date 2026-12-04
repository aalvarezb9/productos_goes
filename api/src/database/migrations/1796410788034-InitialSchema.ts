import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796410788034 implements MigrationInterface {
  name = 'InitialSchema1796410788034';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."user_role" AS ENUM('admin', 'manager')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "username" character varying(100) NOT NULL, "password" character varying(100) NOT NULL, "role" "public"."user_role" NOT NULL, CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("code" character varying(50) NOT NULL, "name" character varying(100), CONSTRAINT "chk_categories_code_upper" CHECK ("code" = upper("code")), CONSTRAINT "PK_77d7eff8a7aaa05457a12b8007a" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "products" ("id" SERIAL NOT NULL, "date_added" TIMESTAMP WITH TIME ZONE NOT NULL, "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL, "added_by" character varying(100) NOT NULL, "modified_by" character varying(100) NOT NULL, "upc_code" bigint NOT NULL, "upc_description" character varying(255), "subcategory_id" integer NOT NULL, CONSTRAINT "UQ_4f832a2106c00d15afab25471fa" UNIQUE ("upc_code"), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_products_subcategory_id" ON "products" ("subcategory_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "subcategories" ("id" SERIAL NOT NULL, "code" character varying(50) NOT NULL, "category_code" character varying(50) NOT NULL, CONSTRAINT "uq_subcategories_category_code" UNIQUE ("category_code", "code"), CONSTRAINT "chk_subcategories_code_upper" CHECK ("code" = upper("code")), CONSTRAINT "PK_793ef34ad0a3f86f09d4837007c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "load_rejects" ("id" SERIAL NOT NULL, "row_number" integer NOT NULL, "raw_line" text NOT NULL, "reason" character varying(255) NOT NULL, CONSTRAINT "UQ_de1141d6ddafe902e3c545a66c3" UNIQUE ("row_number"), CONSTRAINT "PK_f89bea45792ba78c341fa3f49e7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_c9de3a8edea9269ca774c919b9a" FOREIGN KEY ("subcategory_id") REFERENCES "subcategories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subcategories" ADD CONSTRAINT "FK_540e832ce59fa4d5b2b7ad62072" FOREIGN KEY ("category_code") REFERENCES "categories"("code") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subcategories" DROP CONSTRAINT "FK_540e832ce59fa4d5b2b7ad62072"`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_c9de3a8edea9269ca774c919b9a"`,
    );
    await queryRunner.query(`DROP TABLE "load_rejects"`);
    await queryRunner.query(`DROP TABLE "subcategories"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_products_subcategory_id"`,
    );
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."user_role"`);
  }
}
