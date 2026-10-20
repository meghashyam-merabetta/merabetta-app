export type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
  bg: string;
  allProducts?: boolean;
};
export type ProductRecord = {
  id: string;
  name: string;
  subtitle: string;
  categoryId: string;
  price: number;
  mrp: number;
  image: string;
  images?: string[];
  rating: string;
};
export type Lab = {
  id: string;
  name: string;
  description: string;
  rating: string;
  image: string;
  color: string;
  bg: string;
  active: boolean;
  city: string;
  homeCollection: boolean;
};
export type TestDefinition = {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  image: string;
  rating: string;
  parameters: number;
  groups: string[];
};
export type LabOffering = {
  id: string;
  labId: string;
  testId: string;
  price: number;
  mrp: number;
  reportHours: number;
  sampleType: string;
  fasting: string;
  available: boolean;
};
export type CatalogData = {
  categories: Category[];
  products: ProductRecord[];
  labs: Lab[];
  tests: TestDefinition[];
  offerings: LabOffering[];
};
// One sellable ID per lab/test offering. The same test at two labs is two cart items.
export type Product = Omit<ProductRecord, "categoryId"> & {
  categoryId?: string;
  category: string;
  categories?: string[];
  lab?: boolean;
  labId?: string;
  labName?: string;
  testId?: string;
  parameters?: number;
  groups?: string[];
  reportHours?: number;
  reportTime?: string;
  packageCode?: string;
  catalogType?: 'test' | 'package';
  sampleType?: string;
  fasting?: string;
  specimenInstructions?: string;
};
