import { Controller, Get, HttpStatus, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/enums/role.enum';
import {
  ApiEnvelope,
  ApiErrorEnvelope,
} from '../common/swagger/api-envelope.decorator';
import { CatalogService } from './catalog.service';
import { CategoryParamsDto } from './dto/category-params.dto';
import { CategoryDto } from './dto/category.dto';
import { SubcategoryDto } from './dto/subcategory.dto';

/** Consulta de solo lectura, para llenar las listas del formulario. */
@ApiTags('Catálogo')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.MANAGER)
@Controller('categories')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @ApiOperation({ summary: 'Lista las categorías' })
  @ApiEnvelope(CategoryDto, { isArray: true })
  @ApiErrorEnvelope(HttpStatus.UNAUTHORIZED, 'Falta el token o es inválido')
  listCategories(): Promise<CategoryDto[]> {
    return this.catalog.listCategories();
  }

  @Get(':categoryCode/subcategories')
  @ApiOperation({
    summary: 'Lista las subcategorías de una categoría',
    description:
      'El código de la categoría no distingue mayúsculas de minúsculas.',
  })
  @ApiEnvelope(SubcategoryDto, { isArray: true })
  @ApiErrorEnvelope(HttpStatus.UNAUTHORIZED, 'Falta el token o es inválido')
  @ApiErrorEnvelope(HttpStatus.NOT_FOUND, 'La categoría no existe')
  listSubcategories(
    @Param() params: CategoryParamsDto,
  ): Promise<SubcategoryDto[]> {
    return this.catalog.listSubcategories(params.categoryCode);
  }
}
