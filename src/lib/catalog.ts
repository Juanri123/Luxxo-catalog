
import catalogData from './catalog-data.json';

export type Category = {
    name: string;
    imageCount: number;
    previewImage: string | null;
    slug: string;
    metadata?: FolderMetadata;
};

export type Variant = {
    label: string;
    price?: number;
    compareAtPrice?: number;
    isHidden?: boolean;
};

export type FolderMetadata = {
    originalPrice?: number;
    salePrice?: number;
    isOffer?: boolean;
    variants?: Variant[];
    isHidden?: boolean;
    hiddenImages?: string[];
};

export type ContentItem = {
    type: 'category' | 'image';
    name: string;
    src?: string;
    slug?: string;
    count?: number;
    preview?: string | null;
    metadata?: FolderMetadata;
};

export type DirectoryContent = {
    name: string;
    subcategories: ContentItem[];
    images: ContentItem[];
    metadata?: FolderMetadata;
};

/**
 * Normalizes variants that may be missing a label in catalog-data.json.
 */
function normalizeVariants(
    variants?: Partial<Variant>[]
): Variant[] | undefined {
    if (!variants) return undefined;

    return variants.map((variant, index) => ({
        ...variant,
        label: variant.label || `Variante ${index + 1}`
    }));
}

/**
 * Normalizes metadata and its variants.
 */
function normalizeMetadata(
    metadata?: FolderMetadata
): FolderMetadata | undefined {
    if (!metadata) return undefined;

    return {
        ...metadata,
        variants: normalizeVariants(metadata.variants)
    };
}

/**
 * Returns the precomputed categories from the JSON payload.
 */
export async function getCategories(): Promise<Category[]> {
    return catalogData.categories as Category[];
}

/**
 * Returns the content of a directory based on its slugs.
 */
export async function getDirectoryContent(
    slugs: string[]
): Promise<DirectoryContent | null> {
    const slugKey = slugs
        .map((slug) => decodeURIComponent(slug))
        .join('/');

    // Prevent directory traversal.
    if (slugKey.includes('..')) {
        return null;
    }

    // The JSON data may contain incomplete variant objects.
    const contentsMap = catalogData.contents as unknown as Record<
        string,
        DirectoryContent
    >;

    const rawContent = contentsMap[slugKey];

    if (!rawContent) {
        return null;
    }

    // Normalize directory metadata.
    const content: DirectoryContent = {
        ...rawContent,
        metadata: normalizeMetadata(rawContent.metadata),

        // Normalize metadata for subcategories and images as well.
        subcategories: rawContent.subcategories.map((item) => ({
            ...item,
            metadata: normalizeMetadata(item.metadata)
        })),

        images: rawContent.images.map((item) => ({
            ...item,
            metadata: normalizeMetadata(item.metadata)
        }))
    };

    return content;
}
