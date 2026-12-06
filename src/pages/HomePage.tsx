import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { ProductCard } from '../components/ProductCard'
import { OCCASIONS } from '../types'
import type { Occasion, Product } from '../types'

export function HomePage() {
  const [occasion, setOccasion] = useState<Occasion>('CHRISTMAS')
  const [products, setProducts] = useState<Product[]>([])
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    setLoaded(false)
    setError('')
    api<Product[]>(`/api/products?occasion=${occasion}`)
      .then((next) => {
        if (active) {
          setProducts(next)
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Витрината не се зареди.')
        }
      })
      .finally(() => {
        if (active) {
          setLoaded(true)
        }
      })
    return () => {
      active = false
    }
  }, [occasion])

  return (
    <>
      <section className="hero">
        <img src="/hero.jpg" alt="" />
        <div>
          <p className="eyebrow">Домашна кухня</p>
          <h1>Сладки, които миришат на празник.</h1>
          <p>Ани ги меси вкъщи. Поръчваш от тук, тя се обажда да потвърди, после ги приготвя за деня, който избереш.</p>
          <p className="minimum">Минимална поръчка 10 €</p>
          <a className="solid" href="#vitri">Виж сладките</a>
        </div>
      </section>

      <section id="vitri" className="wrap">
        <div className="section-head">
          <div>
            <h2>Какво има тази седмица</h2>
            <p className="minimum">Минимална поръчка 10 €</p>
          </div>
          <div className="chips" role="tablist">
            {OCCASIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === occasion ? 'chip on' : 'chip'}
                onClick={() => setOccasion(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="alert">{error}</p>}
        {!loaded && <p className="hint">Зареждане…</p>}
        {loaded && products.length === 0 && !error && (
          <div className="empty">
            <h3>Още няма сладки за този повод.</h3>
            <p>За този повод още няма сладки.</p>
            <Link to="/" onClick={() => setOccasion('CHRISTMAS')}>Към коледните</Link>
          </div>
        )}
        {loaded && products.length > 0 && (
          <div className="grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        )}
      </section>
    </>
  )
}
