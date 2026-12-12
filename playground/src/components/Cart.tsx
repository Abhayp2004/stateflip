import type { mockData } from '../../mock-data';
import { useFetch } from '../useFetch';

type Item = (typeof mockData.cart)[number];

/** A component we "don't want to edit": StateFlip reaches it through <StateBoundary>. */
export function Cart() {
  const { loading, error, data } = useFetch<Item[]>('/api/cart');
  if (loading) return <p className="muted">Loading cart…</p>;
  if (error || !data) return <p className="muted">Cart unavailable.</p>;

  const total = data.reduce((sum, item) => sum + item.qty * item.price, 0);
  return (
    <>
      <ul className="cart">
        {data.map((item) => (
          <li key={item.id}>
            <span>
              {item.title} <span className="muted">× {item.qty}</span>
            </span>
            <span>${item.qty * item.price}/mo</span>
          </li>
        ))}
      </ul>
      <div className="cart-total">
        <span>Total</span>
        <strong>${total}/mo</strong>
      </div>
      <button className="btn btn-primary btn-block">Checkout</button>
    </>
  );
}

export function CartSkeleton() {
  return (
    <div aria-busy="true">
      <div className="skeleton" style={{ width: '80%' }} />
      <div className="skeleton" style={{ width: '65%', marginTop: 10 }} />
      <div className="skeleton skeleton-lg" style={{ width: '100%', marginTop: 16 }} />
    </div>
  );
}

export function EmptyCart() {
  return (
    <div className="state">
      <strong>Your cart is empty</strong>
      <p>Add seats or storage to upgrade your plan.</p>
      <button className="btn">Browse add-ons</button>
    </div>
  );
}

export function CartError() {
  return (
    <div className="state state-error" role="alert">
      <strong>We couldn't load your cart.</strong>
      <p>Your items are safe. Try again in a moment.</p>
    </div>
  );
}
