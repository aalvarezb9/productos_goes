import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  applyDecorators,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/enums/role.enum';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import {
  ApiEmptyEnvelope,
  ApiEnvelope,
  ApiErrorEnvelope,
} from '../common/swagger/api-envelope.decorator';
import { ProductParamsDto } from './dto/product-params.dto';
import { ProductDto } from './dto/product.dto';
import { SaveProductDto } from './dto/save-product.dto';
import { ProductsService } from './products.service';

/** Documentación común de `PUT` y `PATCH`, que hacen lo mismo. */
const ApiUpdateProduct = (
  summary: string,
): ReturnType<typeof applyDecorators> =>
  applyDecorators(
    ApiOperation({
      summary,
      description:
        'Reemplaza los datos del producto: upcCode, categoryCode y subCategoryCode son obligatorios también al editar.',
    }),
    ApiEnvelope(ProductDto),
    ApiErrorEnvelope(
      HttpStatus.BAD_REQUEST,
      'Falta un campo obligatorio, un dato no es válido o la subcategoría no pertenece a la categoría',
    ),
    ApiErrorEnvelope(HttpStatus.UNAUTHORIZED, 'Falta el token o es inválido'),
    ApiErrorEnvelope(HttpStatus.FORBIDDEN, 'Solo el rol admin puede editar'),
    ApiErrorEnvelope(HttpStatus.NOT_FOUND, 'El producto no existe'),
    ApiErrorEnvelope(HttpStatus.CONFLICT, 'El upcCode ya existe'),
  );

@ApiTags('Productos')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Lista todos los productos del catálogo' })
  @ApiEnvelope(ProductDto, { isArray: true })
  @ApiErrorEnvelope(HttpStatus.UNAUTHORIZED, 'Falta el token o es inválido')
  findAll(): Promise<ProductDto[]> {
    return this.products.findAll();
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Obtiene el detalle de un producto' })
  @ApiEnvelope(ProductDto)
  @ApiErrorEnvelope(HttpStatus.BAD_REQUEST, 'El id no es un entero válido')
  @ApiErrorEnvelope(HttpStatus.UNAUTHORIZED, 'Falta el token o es inválido')
  @ApiErrorEnvelope(HttpStatus.NOT_FOUND, 'El producto no existe')
  findOne(@Param() params: ProductParamsDto): Promise<ProductDto> {
    return this.products.findOne(params.id);
  }

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Crea un producto',
    description:
      'Solo el rol admin. upcCode, categoryCode y subCategoryCode son obligatorios; la subcategoría debe pertenecer a la categoría.',
  })
  @ApiEnvelope(ProductDto, { status: HttpStatus.CREATED })
  @ApiErrorEnvelope(
    HttpStatus.BAD_REQUEST,
    'Falta un campo obligatorio, un dato no es válido o la subcategoría no pertenece a la categoría',
  )
  @ApiErrorEnvelope(HttpStatus.UNAUTHORIZED, 'Falta el token o es inválido')
  @ApiErrorEnvelope(HttpStatus.FORBIDDEN, 'Solo el rol admin puede crear')
  @ApiErrorEnvelope(HttpStatus.CONFLICT, 'El upcCode ya existe')
  create(
    @Body() dto: SaveProductDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductDto> {
    return this.products.create(dto, user);
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  @ApiUpdateProduct('Reemplaza un producto (PUT)')
  replace(
    @Param() params: ProductParamsDto,
    @Body() dto: SaveProductDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductDto> {
    return this.products.update(params.id, dto, user);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiUpdateProduct('Edita un producto (PATCH)')
  edit(
    @Param() params: ProductParamsDto,
    @Body() dto: SaveProductDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductDto> {
    return this.products.update(params.id, dto, user);
  }

  @Get(':id/delete')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Elimina un producto',
    description:
      'Borrado físico, solo para el rol admin. Es un GET porque el enunciado lo define así (se usa desde un enlace de la tabla); ' +
      'al no tener body, el token va en Authorization.',
  })
  @ApiEmptyEnvelope('El producto se eliminó; su upcCode queda libre')
  @ApiErrorEnvelope(HttpStatus.BAD_REQUEST, 'El id no es un entero válido')
  @ApiErrorEnvelope(HttpStatus.UNAUTHORIZED, 'Falta el token o es inválido')
  @ApiErrorEnvelope(HttpStatus.FORBIDDEN, 'Solo el rol admin puede eliminar')
  @ApiErrorEnvelope(HttpStatus.NOT_FOUND, 'El producto no existe')
  remove(@Param() params: ProductParamsDto): Promise<void> {
    return this.products.remove(params.id);
  }
}
