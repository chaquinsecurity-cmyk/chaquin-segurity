"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { products } from "@/lib/products";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type ProductGalleryProps = {
  lang: Locale;
  t: Dictionary;
};

export function ProductGallery({ lang, t: dictionary }: ProductGalleryProps) {
  const t = dictionary.products;

  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);

    useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const savedCart = localStorage.getItem("chaquin-cart");

        if (savedCart) {
          const parsed = JSON.parse(savedCart);
          const validCart: Record<string, number> = {};

          for (const product of products) {
            const quantity = parsed?.[product.id];

            if (Number.isSafeInteger(quantity) && quantity > 0) {
              validCart[product.id] = quantity;
            }
          }

          setCart(validCart);
        }
      } catch {
        console.warn("No se pudo recuperar el carrito.");
      } finally {
        setCartLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (cartLoaded) {
      try {
        localStorage.setItem("chaquin-cart", JSON.stringify(cart));
      } catch {
        console.warn("No se pudo guardar el carrito.");
      }
    }
  }, [cart, cartLoaded]);

  const count = Object.values(cart).reduce(
    (sum, quantity) => sum + quantity,
    0
  );

  const total = products.reduce(
    (sum, product) =>
      sum + product.price * (cart[product.id] || 0),
    0
  );

  function formatPrice(price: number) {
    return (
      new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
      }).format(price) + " COP"
    );
  }

  function addProduct(id: string) {
    setCart((previous) => ({
      ...previous,
      [id]: (previous[id] || 0) + 1,
    }));
  }

  function decreaseProduct(id: string) {
    setCart((previous) => {
      const updated = { ...previous };

      if ((updated[id] || 0) <= 1) {
        delete updated[id];
      } else {
        updated[id] -= 1;
      }

      return updated;
    });
  }

  function removeProduct(id: string) {
    setCart((previous) => {
      const updated = { ...previous };
      delete updated[id];
      return updated;
    });
  }

  return (
    <section
      id="productos"
      className="scroll-mt-24 border-t border-border bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 sm:py-24">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
              {t.eyebrow}
            </p>

            <h2 className="mt-4 font-display text-3xl font-medium sm:text-4xl">
              {t.heading}
            </h2>

            <p className="mt-3 text-sm text-muted">
              {t.notice}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(!cartOpen)}
            aria-expanded={cartOpen}
            aria-controls="shopping-cart"
            className="flex items-center gap-3 border border-accent px-5 py-3 text-accent transition hover:bg-accent/10"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M3 3h2l3 12h11l3-9H6" />
              <circle cx="9" cy="20" r="1" />
              <circle cx="19" cy="20" r="1" />
            </svg>

            {t.cart} ({count})
          </button>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <article
              key={product.id}
              className="flex flex-col overflow-hidden border border-border"
            >
              <div className="relative flex h-52 items-center justify-center bg-white">
                {failedImages.includes(product.id) ? (
                  <span className="text-sm text-muted">
                    {t.unavailable}
                  </span>
                ) : (
                  <Image
                    src={product.image}
                    alt={product.name[lang]}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-contain p-4"
                    onError={() =>
                      setFailedImages((previous) => [
                        ...previous,
                        product.id,
                      ])
                    }
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-xl font-medium">
                  {product.name[lang]}
                </h3>

                <p className="mt-3 flex-1 text-sm leading-6 text-muted">
                  {product.description[lang]}
                </p>

                <p className="mt-5 text-lg font-medium text-accent">
                  {formatPrice(product.price)}
                </p>

                <button
                  type="button"
                  disabled={!cartLoaded}
                  onClick={() => addProduct(product.id)}
                  className="mt-5 w-full border border-accent px-4 py-3 text-sm font-medium text-accent transition hover:bg-accent/10 disabled:opacity-50"
                >
                  {t.add}
                </button>
              </div>
            </article>
          ))}
        </div>

        {cartOpen && (
          <div
            id="shopping-cart"
            className="mt-10 border border-border p-6"
          >
            <h3 className="font-display text-2xl text-accent">
              {t.cart}
            </h3>

            {count === 0 ? (
              <p className="mt-5 text-muted">
                {t.empty}
              </p>
            ) : (
              <>
                {products
                  .filter((product) => cart[product.id] > 0)
                  .map((product) => (
                    <div
                      key={product.id}
                      className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-5"
                    >
                      <div>
                        <h4 className="font-medium">
                          {product.name[lang]}
                        </h4>

                        <p className="mt-1 text-sm text-accent">
                          {formatPrice(
                            product.price * cart[product.id]
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          aria-label={t.decrease}
                          onClick={() =>
                            decreaseProduct(product.id)
                          }
                          className="border border-border px-3 py-1 transition hover:border-accent"
                        >
                          -
                        </button>

                        <span>{cart[product.id]}</span>

                        <button
                          type="button"
                          aria-label={t.increase}
                          onClick={() =>
                            addProduct(product.id)
                          }
                          className="border border-border px-3 py-1 transition hover:border-accent"
                        >
                          +
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            removeProduct(product.id)
                          }
                          className="text-sm text-muted underline transition hover:text-accent"
                        >
                          {t.remove}
                        </button>
                      </div>
                    </div>
                  ))}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setCart({})}
                    className="text-sm text-muted underline transition hover:text-accent"
                  >
                    {t.clear}
                  </button>

                  <p className="text-xl font-medium text-accent">
                    {t.total}: {formatPrice(total)}
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
