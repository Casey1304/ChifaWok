ALTER TABLE "productos" ALTER COLUMN "stock" TYPE DOUBLE PRECISION;

-- Reservar los IDs de los datos demo y conservar los IDs de registros existentes.
SELECT setval('categorias_id_categoria_seq', GREATEST(5, (SELECT MAX(id_categoria) FROM categorias), (SELECT last_value FROM categorias_id_categoria_seq)));
SELECT setval('productos_id_producto_seq', GREATEST(11, (SELECT MAX(id_producto) FROM productos), (SELECT last_value FROM productos_id_producto_seq)));
SELECT setval('clientes_id_cliente_seq', GREATEST(5, (SELECT MAX(id_cliente) FROM clientes), (SELECT last_value FROM clientes_id_cliente_seq)));
SELECT setval('sesiones_voz_id_sesion_seq', GREATEST(4812, (SELECT MAX(id_sesion) FROM sesiones_voz), (SELECT last_value FROM sesiones_voz_id_sesion_seq)));
SELECT setval('pedidos_id_pedido_seq', GREATEST(1044, (SELECT MAX(id_pedido) FROM pedidos), (SELECT last_value FROM pedidos_id_pedido_seq)));
