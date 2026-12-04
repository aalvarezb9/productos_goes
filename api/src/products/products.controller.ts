import { Controller, Get, HttpStatus, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/enums/role.enum';
import {
  ApiEnvelope,
  ApiErrorEnvelope,
} from '../common/swagger/api-envelope.decorator';
import { ProductParamsDto } from './dto/product-params.dto';
import { ProductDto } from './dto/product.dto';
import { ProductsService } from './products.service';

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
}
