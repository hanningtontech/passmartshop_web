import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { Plus, Edit, Trash2, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import AdminLayout from '@/components/AdminLayout'
import { toast } from 'sonner'
import { db, collection, isFirebaseConfigured } from '@/lib/firebase'
import { getDocs, query, orderBy, deleteDoc, doc } from 'firebase/firestore'
import { getDisplayPrice, getMinVariantPrice } from '@/lib/productUtils'

type Product = {
  id: string
  name: string
  categoryId: string
  basePrice?: number
  price?: number
  inStock: boolean
  featured: boolean
  images?: string[]
  hasVariants?: boolean
  subProducts?: {
    images?: string[]
    price?: number | string
  }[]
}

type Category = { id: string; name: string }

export default function AdminProducts() {
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 30

  const loadCategories = () => {
    if (!isFirebaseConfigured) return
    getDocs(query(collection(db, 'categories'), orderBy('displayOrder', 'asc')))
      .then((snap) =>
        setCategories(snap.docs.map((d) => ({ id: d.id, name: (d.data().name as string) ?? d.id })))
      )
      .catch(() => setCategories([]))
  }

  const loadProducts = () => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    getDocs(query(collection(db, 'products')))
      .then((snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }))
        list.sort((a, b) => {
          const at = (a as Product & { createdAt?: { toMillis?: () => number } }).createdAt?.toMillis?.() ?? 0
          const bt = (b as Product & { createdAt?: { toMillis?: () => number } }).createdAt?.toMillis?.() ?? 0
          return bt - at
        })
        setProducts(list)
        setPage(1)
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadCategories()
    loadProducts()
  }, [])

  const filteredProducts = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchCat = !categoryFilter || p.categoryId === categoryFilter
    return matchSearch && matchCat
  })

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * PAGE_SIZE
  const pagedProducts = filteredProducts.slice(start, start + PAGE_SIZE)

  const getCategoryName = (catId: string) =>
    categories.find((c) => c.id === catId)?.name ?? catId

  const handleDelete = async (productId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return
    if (!isFirebaseConfigured) return
    try {
      await deleteDoc(doc(db, 'products', productId))
      toast.success('Product deleted successfully!')
      loadProducts()
    } catch {
      toast.error('Failed to delete product')
    }
  }

  /** Prefer product base price; for variant-only pricing show lowest variant (from KSh). */
  const price = (p: Product) => {
    const base = Number(p.basePrice ?? p.price ?? 0)
    if (Number.isFinite(base) && base > 0) return base
    const minVariant = getMinVariantPrice(p)
    if (minVariant > 0) return minVariant
    return getDisplayPrice(p)
  }

  const priceLabel = (p: Product) => {
    const amount = price(p)
    const hasMultiple =
      Array.isArray(p.subProducts) &&
      p.subProducts.length > 1 &&
      (!(Number(p.basePrice ?? p.price ?? 0) > 0))
    const formatted = `KSh ${Number(amount).toLocaleString('en-KE')}`
    return hasMultiple && amount > 0 ? `from ${formatted}` : formatted
  }

  const thumbnailForProduct = (p: Product): string | undefined => {
    if (p.images && p.images.length > 0) return p.images[0]
    if ((p.hasVariants || (p.subProducts?.length ?? 0) > 0) && Array.isArray(p.subProducts)) {
      for (const sp of p.subProducts) {
        if (sp?.images && sp.images.length > 0) {
          return sp.images[0]
        }
      }
    }
    return undefined
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Products</h1>
            <p className="text-gray-400">Manage your product inventory</p>
          </div>
          <Link href="/admin/products/add">
            <Button className="bg-orange-600 hover:bg-orange-700 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </Link>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Search</label>
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-700 text-white placeholder-gray-500 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 border border-gray-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 border border-gray-600"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700 border-b border-gray-600">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Product Name</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Category</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Price</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Stock</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Featured</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="hover:bg-gray-700/80 transition">
                      <td className="px-6 py-4"><Skeleton className="h-4 w-40 bg-gray-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-24 bg-gray-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-16 bg-gray-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-12 bg-gray-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-12 bg-gray-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-20 bg-gray-700" /></td>
                    </tr>
                  ))
                ) : filteredProducts.length > 0 ? (
                  pagedProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-700/80 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {thumbnailForProduct(product) ? (
                            <img
                              src={thumbnailForProduct(product)}
                              alt={product.name}
                              className="w-10 h-10 rounded object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gray-700 rounded" />
                          )}
                          <span className="text-white font-medium">{product.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-400">{getCategoryName(product.categoryId)}</td>
                      <td className="px-6 py-4 text-white font-medium">{priceLabel(product)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${product.inStock ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                          {product.inStock ? 'In Stock' : 'Out of Stock'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {product.featured ? <span className="text-orange-400 font-medium">★</span> : <span className="text-gray-500">-</span>}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/product/${product.id}`} title="View on store">
                            <Button size="sm" variant="outline" className="bg-gray-700 hover:bg-gray-600 border-gray-600 text-gray-300">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/admin/products/${product.id}/edit`}>
                            <Button size="sm" variant="outline" className="bg-gray-700 hover:bg-gray-600 border-gray-600 text-gray-300">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button size="sm" variant="outline" className="bg-red-900/30 hover:bg-red-800/40 border-red-600 text-red-400" onClick={() => void handleDelete(product.id, product.name)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center">
                      <p className="text-gray-400">No products found</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {!loading && filteredProducts.length > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-gray-500">
              Showing <span className="text-gray-300 font-medium">{start + 1}</span>–
              <span className="text-gray-300 font-medium">{Math.min(start + PAGE_SIZE, filteredProducts.length)}</span> of{' '}
              <span className="text-gray-300 font-medium">{filteredProducts.length}</span>
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
                onClick={() => setPage(1)}
                disabled={safePage === 1}
              >
                First
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
              >
                Prev
              </Button>
              <span className="text-xs text-gray-400 px-2">
                Page <span className="text-gray-200 font-medium">{safePage}</span> /{' '}
                <span className="text-gray-200 font-medium">{totalPages}</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
              >
                Next
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
                onClick={() => setPage(totalPages)}
                disabled={safePage === totalPages}
              >
                Last
              </Button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
