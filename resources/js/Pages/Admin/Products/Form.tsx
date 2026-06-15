import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Category = {
    id: number;
    name: string;
    color: string;
};

type Product = {
    id: number;
    name: string;
    sku: string | null;
    price: number;
    track_stock: boolean;
    stock: number;
    is_active: boolean;
    category_id: number | null;
    image_path: string | null;
};

type Props = {
    product: Product | null;
    categories: Category[];
};

export default function ProductForm({ product, categories }: Props) {
    const editing = !!product;
    const [categoryOptions, setCategoryOptions] = useState<Category[]>(categories);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [newCategoryColor, setNewCategoryColor] = useState('#6366f1');
    const [addingCategory, setAddingCategory] = useState(false);
    const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
    const [categoryError, setCategoryError] = useState<string | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(
        product?.image_path ? `/storage/${product.image_path}` : null
    );

    const { data, setData, post, put, processing, errors, progress } = useForm({
        name: product?.name || '',
        sku: product?.sku || '',
        category_id: product?.category_id ?? null,
        price: product?.price || 0,
        track_stock: product?.track_stock || false,
        stock: product?.stock || 0,
        is_active: product?.is_active ?? true,
        image: null as File | null,
        delete_image: false,
    });

    function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (file) {
            setData('image', file);
            setImagePreview(URL.createObjectURL(file));
        }
    }

    function handleDeleteImage() {
        if (editing) {
            setData('delete_image', true);
            setImagePreview(null);
        }
        setData('image', null);
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        if (editing) {
            put(route('admin.products.update', product.id));
        } else {
            post(route('admin.products.store'));
        }
    }

    async function addCategory() {
        const name = newCategoryName.trim();
        if (!name) {
            setCategoryError('Nama kategori wajib diisi.');
            return;
        }

        setAddingCategory(true);
        setCategoryError(null);

        try {
            const csrfToken = document
                .querySelector('meta[name="csrf-token"]')
                ?.getAttribute('content') || '';

            const response = await fetch(route('admin.categories.store'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({ name, color: newCategoryColor }),
            });

            const payload = await response.json();

            if (!response.ok) {
                const message =
                    payload?.errors?.name?.[0] ||
                    payload?.message ||
                    'Gagal menambahkan kategori.';
                setCategoryError(message);
                return;
            }

            const created = payload.category as Category;
            setCategoryOptions((prev) => {
                if (prev.some((item) => item.id === created.id)) {
                    return prev;
                }
                return [...prev, created].sort((a, b) => a.name.localeCompare(b.name));
            });
            setData('category_id', created.id);
            setNewCategoryName('');
            setNewCategoryColor('#6366f1');
        } catch {
            setCategoryError('Gagal terhubung ke server saat menambah kategori.');
        } finally {
            setAddingCategory(false);
        }
    }

    async function deleteCategory(category: Category) {
        if (!confirm(`Hapus kategori "${category.name}"?`)) {
            return;
        }

        setDeletingCategoryId(category.id);
        setCategoryError(null);

        try {
            const csrfToken = document
                .querySelector('meta[name="csrf-token"]')
                ?.getAttribute('content') || '';

            const response = await fetch(route('admin.categories.destroy', category.id), {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
            });

            const payload = await response.json().catch(() => null);

            if (!response.ok) {
                const message = payload?.message || 'Gagal menghapus kategori.';
                setCategoryError(message);
                return;
            }

            setCategoryOptions((prev) => prev.filter((item) => item.id !== category.id));
            if (data.category_id === category.id) {
                setData('category_id', null);
            }
        } catch {
            setCategoryError('Gagal terhubung ke server saat menghapus kategori.');
        } finally {
            setDeletingCategoryId(null);
        }
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-gray-800">
                        {editing ? 'Edit' : 'Tambah'} Produk
                    </h2>
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {editing ? `ID: ${product?.id}` : 'Produk Baru'}
                    </span>
                </div>
            }
        >
            <Head title={editing ? 'Edit Produk' : 'Tambah Produk'} />

            <div className="py-8">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <form onSubmit={submit} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        
                        {/* Form Header */}
                        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                            <p className="text-sm text-gray-600">
                                {editing 
                                    ? 'Perbarui informasi produk di bawah ini' 
                                    : 'Isi formulir untuk menambahkan produk baru'}
                            </p>
                        </div>

                        <div className="p-6 space-y-8">
                            
                            {/* Section: Informasi Dasar */}
                            <section>
                                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                    Informasi Dasar
                                </h3>
                                <div className="space-y-5">
                                    {/* Product Name */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Nama Produk <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="w-full rounded-lg border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-shadow"
                                            placeholder="Masukkan nama produk"
                                            required
                                        />
                                        {errors.name && (
                                            <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                <span className="inline-block w-1 h-1 rounded-full bg-red-500"></span>
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>

                                    {/* SKU & Category Row */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                SKU
                                            </label>
                                            <input
                                                type="text"
                                                value={data.sku}
                                                onChange={(e) => setData('sku', e.target.value)}
                                                className="w-full rounded-lg border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-shadow"
                                                placeholder="Kode produk (opsional)"
                                            />
                                            {errors.sku && (
                                                <p className="text-red-600 text-xs mt-1.5">{errors.sku}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Kategori
                                            </label>
                                            <select
                                                value={data.category_id ?? ''}
                                                onChange={(e) => setData('category_id', e.target.value ? Number(e.target.value) : null)}
                                                className="w-full rounded-lg border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-shadow bg-white"
                                            >
                                                <option value="">Tanpa Kategori</option>
                                                {categoryOptions.map((cat) => (
                                                    <option key={cat.id} value={cat.id}>
                                                        {cat.name}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.category_id && (
                                                <p className="text-red-600 text-xs mt-1.5">{errors.category_id}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Section: Manajemen Kategori */}
                            <section className="pt-4 border-t border-gray-100">
                                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                    Manajemen Kategori
                                </h3>
                                <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <input
                                            type="text"
                                            value={newCategoryName}
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                            className="flex-1 rounded-lg border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-shadow"
                                            placeholder="Nama kategori baru"
                                            onKeyDown={(e) => e.key === 'Enter' && addCategory()}
                                        />
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="color"
                                                value={newCategoryColor}
                                                onChange={(e) => setNewCategoryColor(e.target.value)}
                                                className="h-10 w-12 rounded-lg border border-gray-300 p-1 bg-white cursor-pointer"
                                                title="Pilih warna kategori"
                                            />
                                            <button
                                                type="button"
                                                onClick={addCategory}
                                                disabled={addingCategory}
                                                className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                                            >
                                                {addingCategory ? 'Menyimpan...' : '+ Tambah'}
                                            </button>
                                        </div>
                                    </div>
                                    
                                    {categoryError && (
                                        <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg border border-red-200">
                                            {categoryError}
                                        </p>
                                    )}
                                    
                                    {categoryOptions.length > 0 && (
                                        <div>
                                            <p className="text-xs text-gray-500 mb-2">Kategori tersedia:</p>
                                            <div className="flex flex-wrap gap-2">
                                                {categoryOptions.map((cat) => (
                                                    <span 
                                                        key={cat.id} 
                                                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm bg-white border border-gray-200 shadow-sm hover:border-indigo-300 transition-colors"
                                                    >
                                                        <span 
                                                            className="inline-block h-3 w-3 rounded-full border border-gray-300 flex-shrink-0" 
                                                            style={{ backgroundColor: cat.color || '#6366f1' }} 
                                                        />
                                                        <span className="text-gray-700">{cat.name}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteCategory(cat)}
                                                            disabled={deletingCategoryId === cat.id}
                                                            className="text-gray-400 hover:text-red-600 disabled:opacity-50 transition-colors ml-1"
                                                            title={`Hapus kategori ${cat.name}`}
                                                        >
                                                            {deletingCategoryId === cat.id ? (
                                                                <span className="animate-pulse">⋯</span>
                                                            ) : (
                                                                <span className="text-lg leading-none">×</span>
                                                            )}
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* Section: Harga & Stok */}
                            <section className="pt-4 border-t border-gray-100">
                                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                    Harga & Stok
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Harga <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Rp</span>
                                            <input
                                                type="number"
                                                value={data.price}
                                                onChange={(e) => setData('price', Number(e.target.value))}
                                                className="w-full pl-12 pr-4 rounded-lg border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-shadow"
                                                min="0"
                                                placeholder="0"
                                                required
                                            />
                                        </div>
                                        {errors.price && (
                                            <p className="text-red-600 text-xs mt-1.5">{errors.price}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="inline-flex items-center gap-2 mb-3 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={data.track_stock}
                                                onChange={(e) => {
                                                    setData('track_stock', e.target.checked);
                                                    if (!e.target.checked) setData('stock', 0);
                                                }}
                                                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                                            />
                                            <span className="text-sm font-medium text-gray-700">Aktifkan pelacakan stok</span>
                                        </label>
                                        
                                        {data.track_stock && (
                                            <div className="animate-fadeIn">
                                                <input
                                                    type="number"
                                                    value={data.stock}
                                                    onChange={(e) => setData('stock', Number(e.target.value))}
                                                    className="w-full rounded-lg border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-shadow"
                                                    min="0"
                                                    placeholder="Jumlah stok awal"
                                                />
                                                {errors.stock && (
                                                    <p className="text-red-600 text-xs mt-1.5">{errors.stock}</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>

                            {/* Section: Gambar Produk */}
                            <section className="pt-4 border-t border-gray-100">
                                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                    Gambar Produk
                                </h3>
                                <div className="space-y-4">
                                    {imagePreview && (
                                        <div className="relative inline-block group">
                                            <img 
                                                src={imagePreview} 
                                                alt="Preview" 
                                                className="h-40 w-40 object-cover rounded-xl border-2 border-gray-200 shadow-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleDeleteImage}
                                                className="absolute -top-2 -right-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 shadow-lg transition-transform hover:scale-110"
                                                title="Hapus gambar"
                                            >
                                                <span className="text-lg leading-none">×</span>
                                            </button>
                                        </div>
                                    )}
                                    
                                    <div className="flex items-center gap-4">
                                        <label className="flex-1">
                                            <span className="sr-only">Pilih gambar</span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleImageChange}
                                                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer transition-colors"
                                            />
                                        </label>
                                        {imagePreview && !data.delete_image && (
                                            <span className="text-xs text-gray-500 whitespace-nowrap">
                                                Format: JPG, PNG • Max: 2MB
                                            </span>
                                        )}
                                    </div>
                                    
                                    {errors.image && (
                                        <p className="text-red-600 text-xs">{errors.image}</p>
                                    )}
                                    
                                    {progress && (
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-xs text-gray-500">
                                                <span>Mengupload...</span>
                                                <span>{progress.percentage || 0}%</span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                                <div 
                                                    className="bg-indigo-600 h-2 rounded-full transition-all duration-300 ease-out"
                                                    style={{ width: `${(progress.percentage || 0)}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* Section: Status */}
                            <section className="pt-4 border-t border-gray-100">
                                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                    Status Produk
                                </h3>
                                <label className="inline-flex items-center gap-3 cursor-pointer group">
                                    <div className="relative">
                                        <input
                                            type="checkbox"
                                            checked={data.is_active}
                                            onChange={(e) => setData('is_active', e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                    </div>
                                    <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors">
                                        {data.is_active ? 'Produk aktif dan dapat dilihat pelanggan' : 'Produk tidak aktif (draft)'}
                                    </span>
                                </label>
                            </section>
                        </div>

                        {/* Form Actions */}
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row gap-3 justify-end">
                            <a
                                href={route('admin.products.index')}
                                className="w-full sm:w-auto text-center px-5 py-2.5 bg-white text-gray-700 text-sm font-medium rounded-lg border border-gray-300 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                            >
                                Batal
                            </a>
                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                            >
                                {processing ? (
                                    <>
                                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                        Menyimpan...
                                    </>
                                ) : (
                                    <>
                                        <span>💾</span>
                                        Simpan Produk
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}