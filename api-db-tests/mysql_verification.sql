-- ============================================================================
-- 22.DÉCEMBRE — MYSQL DATA INTEGRITY & BUSINESS RULES VERIFICATION SCRIPT
-- ============================================================================
-- Mục đích: Đối soát mã hóa PII, giá snapshot trong order_items,
--           đồng bộ tồn kho giữa products & product_variants, và schema/enum.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. KIỂM TRA MÃ HÓA PII (BR-AUTH-02: users.phone & users.address)
-- ----------------------------------------------------------------------------
-- Dữ liệu hợp lệ được mã hóa bằng Laravel Crypt::encryptString() sẽ bắt đầu
-- bằng chuỗi Base64 của JSON payload {"iv":...,"value":...,"mac":...} ('eyJpdiI6...').
SELECT
    id,
    username,
    email,
    role,
    CASE
        WHEN phone IS NULL THEN 'NULL'
        WHEN phone LIKE 'eyJpdiI6%' THEN 'ENCRYPTED (AES-256)'
        ELSE CONCAT('PLAIN_TEXT_WARNING: ', phone)
    END AS phone_encryption_status,
    CASE
        WHEN address IS NULL THEN 'NULL'
        WHEN address LIKE 'eyJpdiI6%' THEN 'ENCRYPTED (AES-256)'
        ELSE CONCAT('PLAIN_TEXT_WARNING: ', LEFT(address, 30))
    END AS address_encryption_status
FROM users
ORDER BY id;

-- ----------------------------------------------------------------------------
-- 2. ĐỐI SOÁT GIÁ SNAPSHOT TRONG order_items (BR-ORD-03)
-- ----------------------------------------------------------------------------
-- Kiểm tra tính nhất quán giữa dòng hàng snapshot (order_items.subtotal = price * quantity)
-- và tổng tiền đơn hàng (orders.total_amount = GREATEST(0, subtotal + shipping_fee - discount_amount)).
SELECT
    o.id AS order_id,
    o.order_code,
    o.order_status,
    o.subtotal AS order_subtotal,
    ROUND(SUM(oi.price * oi.quantity), 2) AS sum_items_snapshot,
    o.discount_amount,
    o.shipping_fee,
    o.total_amount,
    GREATEST(0, ROUND(o.subtotal + o.shipping_fee - o.discount_amount, 2)) AS expected_total,
    CASE
        WHEN ABS(o.subtotal - SUM(oi.price * oi.quantity)) > 0.01 THEN 'MISMATCH_SUBTOTAL'
        WHEN ABS(o.total_amount - GREATEST(0, o.subtotal + o.shipping_fee - o.discount_amount)) > 0.01 THEN 'MISMATCH_TOTAL'
        ELSE 'OK'
    END AS financial_integrity
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id, o.order_code, o.order_status, o.subtotal, o.discount_amount, o.shipping_fee, o.total_amount
HAVING financial_integrity <> 'OK'
LIMIT 20;

-- So sánh giá snapshot lúc đặt hàng với giá hiện hành của sản phẩm gốc
-- (Nếu sản phẩm gốc đã đổi giá, order_items.price vẫn phải giữ nguyên giá cũ).
SELECT
    oi.order_id,
    o.order_code,
    oi.product_id,
    oi.product_name,
    oi.price AS snapshot_unit_price,
    p.price AS current_product_price,
    p.sale_price AS current_sale_price,
    o.created_at
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
LEFT JOIN products p ON p.id = oi.product_id
ORDER BY oi.id DESC
LIMIT 15;

-- ----------------------------------------------------------------------------
-- 3. ĐỐI SOÁT ĐỒNG BỘ TỒN KHO (BR-PROD-03: products vs product_variants)
-- ----------------------------------------------------------------------------
-- Tổng quantity các biến thể phải khớp products.stock_quantity,
-- và nếu tổng tồn kho <= 0 thì products.status phải là 'out_of_stock'.
SELECT
    p.id AS product_id,
    p.name,
    p.status AS product_status,
    p.stock_quantity AS cached_stock,
    COALESCE(SUM(pv.quantity), 0) AS actual_variants_stock,
    CASE
        WHEN p.stock_quantity <> COALESCE(SUM(pv.quantity), 0) THEN 'STOCK_DRIFT'
        WHEN COALESCE(SUM(pv.quantity), 0) <= 0 AND p.status = 'active' THEN 'SHOULD_BE_OUT_OF_STOCK'
        ELSE 'SYNCED'
    END AS sync_status
FROM products p
LEFT JOIN product_variants pv ON pv.product_id = p.id
WHERE p.deleted_at IS NULL
GROUP BY p.id, p.name, p.status, p.stock_quantity
HAVING sync_status <> 'SYNCED';

-- ----------------------------------------------------------------------------
-- 4. KIỂM TRA SCHEMA & ENUM LIÊN QUAN ĐẾN BUG-01, BUG-04, BUG-06
-- ----------------------------------------------------------------------------
-- BUG-01: Xác nhận product_variants lưu thuộc tính trong cột JSON variant_attributes (không có cột size/color_name)
SHOW COLUMNS FROM product_variants;

-- BUG-04: Đối chiếu shipping_fee = 0.00 trên các đơn hàng tạo gần đây có subtotal < 500,000đ
SELECT
    order_code,
    user_id,
    subtotal,
    shipping_fee,
    discount_amount,
    total_amount,
    payment_method,
    order_status,
    created_at
FROM orders
WHERE subtotal < 500000
ORDER BY id DESC
LIMIT 10;

-- BUG-06: Xác nhận enum thực tế của orders.order_status trong MySQL
SHOW COLUMNS FROM orders LIKE 'order_status';
SELECT order_status, COUNT(*) AS total_orders
FROM orders
GROUP BY order_status;
