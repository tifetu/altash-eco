import { Menu, Search, ShoppingCart } from "lucide-react";
import type { FormEvent } from "react";
import type { User } from "../types";

type Props = {
  user: User | null;
  cartCount: number;
  category: string;
  search: string;
  setSearch: (value: string) => void;
  setSubmittedSearch: (value: string) => void;
  setCategory: (value: string) => void;
  setDealsOnly: (value: boolean) => void;
  openCart: () => void;
  openAccount: () => void;
  openOrders: () => void;
  resetStore: () => void;
  categories?: string[];
};

const defaultSearchCategories = [
  "All",
  "Furniture",
  "Lighting",
  "Decor",
  "Textiles",
  "Dining",
  "Workspace",
];

export default function StoreHeader(props: Props) {
  const searchCategories = props.categories?.length
    ? props.categories
    : defaultSearchCategories;
  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    props.setSubmittedSearch(props.search);
    document.querySelector("#catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  const selectDepartment = (item: string) => {
    if (item === "Today’s Deals") {
      props.setCategory("All");
      props.setDealsOnly(true);
    } else if (["Furniture", "Lighting", "Workspace"].includes(item)) {
      props.setDealsOnly(false);
      props.setCategory(item);
    } else {
      props.setDealsOnly(false);
      props.setCategory("All");
    }
    document.querySelector("#catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <header className="amazon-header">
        <button
          className="amazon-brand"
          type="button"
          onClick={props.resetStore}
        >
          <span>altash</span>
          <small>.market</small>
        </button>
        <form className="search-bar" onSubmit={submitSearch}>
          <select
            className="search-category"
            aria-label="Search department"
            value={props.category}
            onChange={(event) => props.setCategory(event.target.value)}
          >
            {searchCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            value={props.search}
            onChange={(event) => props.setSearch(event.target.value)}
            placeholder="Search Altash"
            aria-label="Search products"
          />
          <button type="submit" className="search-button" aria-label="Search">
            <Search size={22} />
          </button>
        </form>
        <button
          className="account-link"
          type="button"
          onClick={props.openAccount}
        >
          <small>
            {props.user ? `Hello, ${props.user.first_name}` : "Hello, sign in"}
          </small>
          <strong>Account & Lists</strong>
        </button>
        <button
          className="returns-link"
          type="button"
          onClick={props.openOrders}
        >
          <small>Returns</small>
          <strong>& Orders</strong>
        </button>
        <button className="cart-link" type="button" onClick={props.openCart}>
          <span className="cart-count">{props.cartCount}</span>
          <ShoppingCart size={30} />
          <strong>Cart</strong>
        </button>
      </header>
      <nav className="department-bar">
        <button
          type="button"
          className="department-menu"
          onClick={props.resetStore}
        >
          <Menu size={20} /> All
        </button>
        {[
          "Today’s Deals",
          "Best Sellers",
          "New Releases",
          "Home",
          "Furniture",
          "Lighting",
          "Workspace",
        ].map((item) => (
          <button
            type="button"
            key={item}
            onClick={() => selectDepartment(item)}
          >
            {item}
          </button>
        ))}
      </nav>
    </>
  );
}
