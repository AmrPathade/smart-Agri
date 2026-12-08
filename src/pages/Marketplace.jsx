import { useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    ShoppingCart,
    MapPin,
    Package,
    Leaf,
    SlidersHorizontal,
} from "lucide-react";
import "./Marketplace.css";

const API = "http://localhost:5000/api/marketplace";

export default function Marketplace() {
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All");
    const [sort, setSort] = useState("newest");

    //   const token =
    //     sessionStorage.getItem("token") ||
    //     sessionStorage.getItem("authToken");


    const token = sessionStorage.getItem("kc_token");


    const fetchListings = async () => {
        setLoading(true);
        setError("");

        if (!token) {
            setError("Please log in as a buyer to access the marketplace.");
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(API, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load marketplace");
            }

            setListings(data.listings || []);
        } catch (err) {
            setError(err.message || "Unable to load listings");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchListings();
    }, []);

    const getCropCategory = (listing) => {
        const crop = listing.crop || {};

        return (
            crop.category ||
            crop.cropCategory ||
            crop.cropType ||
            crop.type ||
            "Other"
        );
    };

    const getFarmerName = (listing) => {
        const farmer = listing.farmer || {};

        return (
            farmer.name ||
            farmer.fullName ||
            farmer.username ||
            farmer.email ||
            "Farmer"
        );
    };

    const getCropImage = (listing) => {
        return listing.image || listing.crop?.image || "";
    };

    const categories = useMemo(() => {
        const unique = [
            ...new Set(listings.map(getCropCategory)),
        ];

        return ["All", ...unique];
    }, [listings]);

    const filteredListings = useMemo(() => {
        let result = listings.filter((listing) => {
            const cropName = listing.cropName || "";
            const farmerName = getFarmerName(listing);
            const cropCategory = getCropCategory(listing);
            const description = listing.description || "";

            const searchMatch = `${cropName} ${farmerName} ${cropCategory} ${description}`
                .toLowerCase()
                .includes(search.toLowerCase());

            const categoryMatch =
                category === "All" || cropCategory === category;

            return searchMatch && categoryMatch;
        });

        if (sort === "price-low") {
            result.sort(
                (a, b) => Number(a.pricePerUnit) - Number(b.pricePerUnit)
            );
        }

        if (sort === "price-high") {
            result.sort(
                (a, b) => Number(b.pricePerUnit) - Number(a.pricePerUnit)
            );
        }

        if (sort === "newest") {
            result.sort(
                (a, b) =>
                    new Date(b.createdAt || 0) -
                    new Date(a.createdAt || 0)
            );
        }

        return result;
    }, [listings, search, category, sort]);

    const addToCart = (listing) => {
        try {
            const existingCart = JSON.parse(
                localStorage.getItem("buyer_cart") || "[]"
            );

            const existingItem = existingCart.find(
                (item) => item.listingId === listing._id
            );

            if (existingItem) {
                const nextQuantity =
                    Number(existingItem.quantity) + 1;

                if (nextQuantity > listing.sellingQuantity) {
                    alert("Maximum available stock reached.");
                    return;
                }

                existingItem.quantity = nextQuantity;
            } else {
                existingCart.push({
                    listingId: listing._id,
                    farmerId: listing.farmer?._id || listing.farmer,
                    cropName: listing.cropName,
                    image: getCropImage(listing),
                    pricePerUnit: listing.pricePerUnit,
                    quantityUnit: listing.quantityUnit,
                    availableQuantity: listing.sellingQuantity,
                    quantity: 1,
                    farmerName: getFarmerName(listing),
                });
            }

            localStorage.setItem(
                "buyer_cart",
                JSON.stringify(existingCart)
            );

            alert(`${listing.cropName} added to cart.`);
        } catch (error) {
            console.error("ADD TO CART ERROR:", error);
            alert("Unable to add item to cart.");
        }
    };

    return (
        <div className="buyer-marketplace">

            <div className="marketplace-header">
                <div>
                    <span className="marketplace-eyebrow">
                        FARM DIRECT MARKET
                    </span>

                    <h1>Marketplace</h1>

                    <p>
                        Discover fresh produce directly from farmers.
                    </p>
                </div>

                <button
                    className="market-refresh"
                    onClick={fetchListings}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="marketplace-banner">
                <div className="marketplace-banner-content">
                    <span>DIRECT FROM FARM</span>

                    <h2>Fresh produce.<br />Fair prices.</h2>

                    <p>
                        Explore fresh crops and connect directly
                        with farmers.
                    </p>
                </div>

                <div className="marketplace-banner-icon">
                    <Leaf size={72} strokeWidth={1.2} />
                </div>
            </div>

            <div className="marketplace-toolbar">

                <div className="market-search">
                    <Search size={18} />

                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search crops or farmers..."
                    />
                </div>

                <div className="market-sort">
                    <SlidersHorizontal size={16} />

                    <select
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                    >
                        <option value="newest">Newest listings</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                    </select>
                </div>
            </div>

            <div className="market-category-list">
                {categories.map((item) => (
                    <button
                        key={item}
                        className={
                            category === item
                                ? "market-category active"
                                : "market-category"
                        }
                        onClick={() => setCategory(item)}
                    >
                        {item}
                    </button>
                ))}
            </div>

            <div className="marketplace-results-header">
                <div>
                    <h2>Available Produce</h2>
                    <p>
                        {filteredListings.length} listings available
                    </p>
                </div>
            </div>

            {loading ? (
                <div className="marketplace-state">
                    Loading marketplace...
                </div>
            ) : error ? (
                <div className="marketplace-state market-error">
                    <p>{error}</p>

                    <button onClick={fetchListings}>
                        Try Again
                    </button>
                </div>
            ) : filteredListings.length === 0 ? (
                <div className="marketplace-state">
                    <Package size={42} />

                    <h3>No crops found</h3>

                    <p>
                        No matching active listings are available right now.
                    </p>
                </div>
            ) : (
                <div className="marketplace-grid">
                    {filteredListings.map((listing) => (
                        <article
                            className="market-product-card"
                            key={listing._id}
                        >

                            <div className="market-product-image">
                                {getCropImage(listing) ? (
                                    <img
                                        src={getCropImage(listing)}
                                        alt={listing.cropName}
                                    />
                                ) : (
                                    <div className="market-image-placeholder">
                                        <Leaf size={40} />
                                    </div>
                                )}

                                <span className="market-product-category">
                                    {getCropCategory(listing)}
                                </span>
                            </div>

                            <div className="market-product-body">

                                <div className="market-product-title-row">
                                    <h3>{listing.cropName}</h3>
                                </div>

                                <div className="market-product-price">
                                    <span>
                                        ₹{Number(listing.pricePerUnit).toLocaleString("en-IN")}
                                    </span>

                                    <small>
                                        / {listing.quantityUnit}
                                    </small>
                                </div>

                                <div className="market-product-stock">
                                    <Package size={15} />

                                    <span>
                                        {listing.sellingQuantity}{" "}
                                        {listing.quantityUnit} available
                                    </span>
                                </div>

                                <div className="market-farmer-info">
                                    <div className="market-farmer-avatar">
                                        {getFarmerName(listing)
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>

                                    <div className="market-farmer-details">
                                        <span className="market-farmer-label">
                                            Listed by
                                        </span>

                                        <strong>{getFarmerName(listing)}</strong>
                                    </div>
                                </div>

                                {listing.description && (
                                    <p className="market-product-description">
                                        {listing.description}
                                    </p>
                                )}

                                <button
                                    className="market-add-cart"
                                    onClick={() => addToCart(listing)}
                                >
                                    <ShoppingCart size={17} />
                                    Add to Cart
                                </button>

                            </div>
                        </article>
                    ))}
                </div>
            )}

        </div>
    );
}