import { plainToInstance } from 'class-transformer';
import { TO_DTO_OPTIONS } from '../../common/utils/to-dto-options';
import { Category } from '../../database/entities/category.entity';
import { Subcategory } from '../../database/entities/subcategory.entity';
import { CategoryDto } from './category.dto';
import { SubcategoryDto } from './subcategory.dto';

describe('CategoryDto (plainToInstance)', () => {
  const entity = {
    code: 'LAC',
    name: 'Lácteos',
    subcategories: [{ id: 1, code: 'LAC-LEC' }],
  } as Category;

  it('expone solo code y name', () => {
    const dto = plainToInstance(CategoryDto, entity, TO_DTO_OPTIONS);

    expect(dto).toBeInstanceOf(CategoryDto);
    expect(dto).toEqual({ code: 'LAC', name: 'Lácteos' });
    expect(Object.keys(dto)).toEqual(['code', 'name']);
  });

  it('conserva un name null', () => {
    const dto = plainToInstance(
      CategoryDto,
      { code: 'BEB', name: null } as Category,
      TO_DTO_OPTIONS,
    );
    expect(dto.name).toBeNull();
  });

  it('transforma un arreglo en un arreglo de instancias', () => {
    const dtos = plainToInstance(CategoryDto, [entity, entity], TO_DTO_OPTIONS);
    expect(dtos).toHaveLength(2);
    expect(dtos[0]).toBeInstanceOf(CategoryDto);
  });
});

describe('SubcategoryDto (plainToInstance)', () => {
  const entity = {
    id: 5,
    code: 'LAC-LEC',
    categoryCode: 'LAC',
    category: { code: 'LAC' },
    products: [],
  } as unknown as Subcategory;

  it('expone solo code y categoryCode', () => {
    const dto = plainToInstance(SubcategoryDto, entity, TO_DTO_OPTIONS);

    expect(dto).toBeInstanceOf(SubcategoryDto);
    expect(dto).toEqual({ code: 'LAC-LEC', categoryCode: 'LAC' });
    expect(Object.keys(dto).sort()).toEqual(['categoryCode', 'code']);
  });
});
