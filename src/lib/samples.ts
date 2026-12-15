export interface SampleImage {
  id: 'portrait' | 'product' | 'pet';
  labelKey: 'samplePortrait' | 'sampleProduct' | 'samplePet';
  fileName: string;
  url: string;
}

const base = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export const SAMPLE_IMAGES: SampleImage[] = [
  {
    id: 'portrait',
    labelKey: 'samplePortrait',
    fileName: 'portrait-sample.jpg',
    url: `${base}samples/portrait.jpg`,
  },
  {
    id: 'product',
    labelKey: 'sampleProduct',
    fileName: 'sneaker-sample.jpg',
    url: `${base}samples/product.jpg`,
  },
  {
    id: 'pet',
    labelKey: 'samplePet',
    fileName: 'pet-sample.jpg',
    url: `${base}samples/pet.jpg`,
  },
];
