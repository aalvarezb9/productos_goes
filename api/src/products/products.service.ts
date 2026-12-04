import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { UsersRepository } from '../auth/users.repository';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { isUniqueViolation } from '../common/utils/is-unique-violation';
import { TO_DTO_OPTIONS } from '../common/utils/to-dto-options';
import { ProductDto } from './dto/product.dto';
import { SaveProductDto } from './dto/save-product.dto';
import { ProductValues } from './interfaces/product-values.interface';
import { ProductsRepository } from './products.repository';

/** Se usa como autor de la auditoría si el usuario del token ya no existe. */
const UNKNOWN_ACTOR = 'sistema';

@Injectable()
export class ProductsService {
  constructor(
    private readonly products: ProductsRepository,
    private readonly users: UsersRepository,
  ) {}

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

  /**
   * Crea el producto. La auditoría se guarda tal como llega del formulario; lo
   * que falte se completa con la fecha actual y el usuario autenticado. Un
   * `upcCode` repetido lo detecta el índice `UNIQUE` (409), no una consulta previa.
   */
  async create(dto: SaveProductDto, user: JwtPayload): Promise<ProductDto> {
    const subcategoryId = await this.resolveSubcategory(dto);
    const now = new Date();
    const needsActor =
      dto.addedBy === undefined || dto.modifiedBy === undefined;
    const actor = needsActor ? await this.actorName(user) : '';

    const values: ProductValues = {
      upcCode: dto.upcCode,
      upcDescription: dto.upcDescription ?? null,
      subcategoryId,
      dateAdded: dto.dateAdded ?? now,
      updatedDate: dto.updatedDate ?? now,
      addedBy: dto.addedBy ?? actor,
      modifiedBy: dto.modifiedBy ?? actor,
    };

    let id: number;
    try {
      id = await this.products.insert(values);
    } catch (error) {
      throw this.translateWriteError(error, dto.upcCode);
    }
    return this.findOne(id);
  }

  /**
   * Reemplaza los datos del producto (PUT y PATCH hacen lo mismo). Si no vienen,
   * se conservan `dateAdded` y `addedBy`; `updatedDate` y `modifiedBy` se
   * actualizan con la fecha actual y el usuario autenticado.
   */
  async update(
    id: number,
    dto: SaveProductDto,
    user: JwtPayload,
  ): Promise<ProductDto> {
    const existing = await this.products.findById(id);
    if (!existing) {
      throw new NotFoundException(`El producto ${id} no existe`);
    }
    const subcategoryId = await this.resolveSubcategory(dto);
    const actor =
      dto.modifiedBy === undefined ? await this.actorName(user) : '';

    const values: ProductValues = {
      upcCode: dto.upcCode,
      upcDescription: dto.upcDescription ?? null,
      subcategoryId,
      dateAdded: dto.dateAdded ?? existing.dateAdded,
      updatedDate: dto.updatedDate ?? new Date(),
      addedBy: dto.addedBy ?? existing.addedBy,
      modifiedBy: dto.modifiedBy ?? actor,
    };

    try {
      await this.products.update(id, values);
    } catch (error) {
      throw this.translateWriteError(error, dto.upcCode);
    }
    return this.findOne(id);
  }

  /** Borrado físico: el producto desaparece y su `upcCode` queda libre. */
  async remove(id: number): Promise<void> {
    if (!(await this.products.deleteById(id))) {
      throw new NotFoundException(`El producto ${id} no existe`);
    }
  }

  /** La subcategoría debe pertenecer a la categoría indicada. */
  private async resolveSubcategory(dto: SaveProductDto): Promise<number> {
    const id = await this.products.findSubcategoryId(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    if (id === null) {
      throw new BadRequestException(
        `La subcategoría ${dto.subCategoryCode} no pertenece a la categoría ${dto.categoryCode}`,
      );
    }
    return id;
  }

  private async actorName(user: JwtPayload): Promise<string> {
    return (await this.users.findUsernameById(user.sub)) ?? UNKNOWN_ACTOR;
  }

  /** Un `UNIQUE` violado es un 409; cualquier otro error se propaga sin cambios. */
  private translateWriteError(error: unknown, upcCode: string): Error {
    if (isUniqueViolation(error)) {
      return new ConflictException(`El upcCode ${upcCode} ya existe`);
    }
    return error instanceof Error ? error : new Error(String(error));
  }
}
