import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { searchProperties } from "../api/property.api";
import { getCategories, getCities } from "../api/lookup.api";
import type {
  Category,
  City,
  Pagination as PageInfo,
  Property,
} from "../types/property";
import PropertyCard from "../components/PropertyCard";
import PropertyFilters from "../components/PropertyFilters";
import Pagination from "../components/Pagination";
import { getErrorMessage } from "../utils/errors";

const PAGE_SIZE = 9;

export default function Properties() {
  const [params, setParams] = useSearchParams();
  const queryString = params.toString();

  const [items, setItems] = useState<Property[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter dropdown data (loaded once)
  useEffect(() => {
    Promise.all([getCategories(), getCities()])
      .then(([cats, cts]) => {
        setCategories(cats);
        setCities(cts);
      })
      .catch(() => {
        /* the filters still work as text without the lists */
      });
  }, []);

  // Search results, reloaded whenever the URL query changes
  useEffect(() => {
    let cancelled = false;
    const q = new URLSearchParams(queryString);
    q.set("pageSize", String(PAGE_SIZE));

    searchProperties(q)
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setPageInfo(result.pagination);
      })
      .catch((err) => {
        if (!cancelled)
          setError(getErrorMessage(err, "Could not load properties."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [queryString]);

  const applyFilters = (values: Record<string, string>) => {
    setLoading(true);
    setError("");
    const next = new URLSearchParams();
    Object.entries(values).forEach(([key, value]) => {
      if (value.trim()) next.set(key, value.trim());
    });
    setParams(next); // page resets to 1 because it is not copied
  };

  const goToPage = (page: number) => {
    setLoading(true);
    setError("");
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const page = Number(params.get("page")) || 1;

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1 className="page-title">Find your next home</h1>
          <p className="muted">Search by location, price and type.</p>
        </div>
      </div>

      {/* key remounts the form when the URL changes, so it always shows what is applied */}
      <PropertyFilters
        key={queryString}
        params={params}
        categories={categories}
        cities={cities}
        onApply={applyFilters}
        onClear={() => setParams(new URLSearchParams())}
      />

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}

      {!loading && !error && (
        <p className="muted">
          {pageInfo?.total ?? 0}{" "}
          {pageInfo?.total === 1 ? "property" : "properties"} found
        </p>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="card empty">
          No properties match your search. Try clearing some filters.
        </div>
      )}

      <div className="prop-grid">
        {items.map((p) => (
          <PropertyCard key={p.documentId} property={p} />
        ))}
      </div>

      {pageInfo && (
        <Pagination
          page={page}
          pageCount={pageInfo.pageCount}
          onChange={goToPage}
        />
      )}
    </div>
  );
}
