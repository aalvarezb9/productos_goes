import { Injectable, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { TO_DTO_OPTIONS } from '../common/utils/to-dto-options';
import { ProductDto } from './dto/product.dto';
import { ProductsRepository } from './products.repository';

@Injectable()
export class ProductsService {
  constructor(private readonly products: ProductsRepository) {}

  async findAll(): Promise<ProductDto[]> {
    const products = await this.products.findAll();
    return plainToInstance(ProductDto, products, TO_DTO_OPTIONS);
  }

  async findOne(id: number): Promise<ProductDto> {
    const product = await this.products.findById(id);
    if (!product) {
      throw new NotFoundException(`El producto ${id} no existe`);
    }
    return plainToInstance(ProductDto, product, TO_DTO_OPTIONS);
  }
}
