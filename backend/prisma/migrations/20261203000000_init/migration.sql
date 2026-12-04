-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('ADMIN', 'CLIENTE');

-- CreateEnum
CREATE TYPE "NivelCliente" AS ENUM ('ORO_VIP', 'FRECUENTE', 'NUEVO');

-- CreateEnum
CREATE TYPE "CanalCliente" AS ENUM ('VOICE_AI', 'WEB', 'APP');

-- CreateEnum
CREATE TYPE "EstadoPedido" AS ENUM ('PENDIENTE', 'EN_PREPARACION', 'ENTREGADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoEntrega" AS ENUM ('DELIVERY', 'RECOJO', 'SALON');

-- CreateEnum
CREATE TYPE "OrigenPedido" AS ENUM ('VOICE_AI', 'WEB');

-- CreateEnum
CREATE TYPE "PrioridadPedido" AS ENUM ('ALTA', 'NORMAL');

-- CreateEnum
CREATE TYPE "EstadoSesionVoz" AS ENUM ('FINALIZADA', 'EN_CURSO', 'ACLARANDO');

-- CreateTable
CREATE TABLE "categorias" (
    "id_categoria" SERIAL NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "descripcion" TEXT NOT NULL,
    "icono" VARCHAR(40) NOT NULL,

    CONSTRAINT "categorias_pkey" PRIMARY KEY ("id_categoria")
);

-- CreateTable
CREATE TABLE "productos" (
    "id_producto" SERIAL NOT NULL,
    "nombre" VARCHAR(150) NOT NULL,
    "descripcion" TEXT NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "id_categoria" INTEGER NOT NULL,
    "disponible" BOOLEAN NOT NULL DEFAULT true,
    "imagen" TEXT NOT NULL,
    "destacado" BOOLEAN NOT NULL DEFAULT false,
    "porciones" VARCHAR(80),
    "sinonimos_voz" TEXT[],
    "tiempo_preparacion_min" INTEGER,
    "ventas_mes" INTEGER NOT NULL DEFAULT 0,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id_producto")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id_usuario" SERIAL NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "apellido" VARCHAR(80) NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "telefono" VARCHAR(30),
    "direccion" TEXT,
    "rol" "RolUsuario" NOT NULL DEFAULT 'CLIENTE',
    "password_hash" TEXT NOT NULL,
    "password_salt" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id_cliente" SERIAL NOT NULL,
    "id_usuario" INTEGER,
    "nombre" VARCHAR(80) NOT NULL,
    "apellido" VARCHAR(80) NOT NULL,
    "telefono" VARCHAR(30) NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "direccion" TEXT NOT NULL,
    "distrito" VARCHAR(80) NOT NULL,
    "nivel" "NivelCliente" NOT NULL DEFAULT 'NUEVO',
    "pedidos_totales" INTEGER NOT NULL DEFAULT 0,
    "gasto_total" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "canal_habitual" "CanalCliente" NOT NULL DEFAULT 'WEB',
    "plato_favorito" TEXT,
    "ultimo_pedido" TEXT,
    "puntos_dragon" INTEGER NOT NULL DEFAULT 0,
    "perfil_voz" JSONB,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id_cliente")
);

-- CreateTable
CREATE TABLE "sesiones_voz" (
    "id_sesion" SERIAL NOT NULL,
    "codigo_llamada" VARCHAR(30) NOT NULL,
    "id_cliente" INTEGER,
    "cliente_nombre" TEXT NOT NULL,
    "ubicacion" TEXT NOT NULL,
    "canal" VARCHAR(60) NOT NULL,
    "fecha" DATE NOT NULL,
    "hora" VARCHAR(20) NOT NULL,
    "duracion_segundos" INTEGER NOT NULL,
    "exitosa" BOOLEAN NOT NULL DEFAULT true,
    "confianza" DECIMAL(5,2) NOT NULL,
    "transcripcion_usuario" TEXT NOT NULL,
    "respuesta_mei" TEXT NOT NULL,
    "platos_identificados" TEXT[],
    "modificadores_jerga" TEXT[],
    "estado" "EstadoSesionVoz" NOT NULL DEFAULT 'FINALIZADA',
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesiones_voz_pkey" PRIMARY KEY ("id_sesion")
);

-- CreateTable
CREATE TABLE "pedidos" (
    "id_pedido" SERIAL NOT NULL,
    "codigo" VARCHAR(20) NOT NULL,
    "id_cliente" INTEGER NOT NULL,
    "cliente_nombre" TEXT NOT NULL,
    "cliente_telefono" TEXT NOT NULL,
    "cliente_direccion" TEXT,
    "id_sesion_voz" INTEGER,
    "fecha_pedido" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hora_pedido" VARCHAR(20) NOT NULL,
    "tiempo_estimado_entrega" TEXT,
    "estado" "EstadoPedido" NOT NULL DEFAULT 'PENDIENTE',
    "subtotal" DECIMAL(10,2) NOT NULL,
    "impuestos" DECIMAL(10,2) NOT NULL,
    "total" DECIMAL(10,2) NOT NULL,
    "tipo_entrega" "TipoEntrega" NOT NULL,
    "mesa" TEXT,
    "repartidor" TEXT,
    "notas" TEXT,
    "origen" "OrigenPedido" NOT NULL DEFAULT 'WEB',
    "prioridad" "PrioridadPedido" NOT NULL DEFAULT 'NORMAL',
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id_pedido")
);

-- CreateTable
CREATE TABLE "detalle_pedido" (
    "id_detalle" SERIAL NOT NULL,
    "id_pedido" INTEGER NOT NULL,
    "id_producto" INTEGER NOT NULL,
    "nombre_producto" TEXT NOT NULL,
    "cantidad" DECIMAL(6,2) NOT NULL,
    "precio_unitario" DECIMAL(10,2) NOT NULL,
    "subtotal" DECIMAL(10,2) NOT NULL,
    "notas_especiales" TEXT,

    CONSTRAINT "detalle_pedido_pkey" PRIMARY KEY ("id_detalle")
);

-- CreateIndex
CREATE UNIQUE INDEX "categorias_nombre_key" ON "categorias"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_slug_key" ON "categorias"("slug");

-- CreateIndex
CREATE INDEX "productos_id_categoria_idx" ON "productos"("id_categoria");

-- CreateIndex
CREATE INDEX "productos_disponible_idx" ON "productos"("disponible");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_id_usuario_key" ON "clientes"("id_usuario");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_email_key" ON "clientes"("email");

-- CreateIndex
CREATE INDEX "clientes_nivel_idx" ON "clientes"("nivel");

-- CreateIndex
CREATE INDEX "clientes_distrito_idx" ON "clientes"("distrito");

-- CreateIndex
CREATE UNIQUE INDEX "sesiones_voz_codigo_llamada_key" ON "sesiones_voz"("codigo_llamada");

-- CreateIndex
CREATE INDEX "sesiones_voz_id_cliente_idx" ON "sesiones_voz"("id_cliente");

-- CreateIndex
CREATE INDEX "sesiones_voz_fecha_idx" ON "sesiones_voz"("fecha");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_codigo_key" ON "pedidos"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_id_sesion_voz_key" ON "pedidos"("id_sesion_voz");

-- CreateIndex
CREATE INDEX "pedidos_id_cliente_idx" ON "pedidos"("id_cliente");

-- CreateIndex
CREATE INDEX "pedidos_estado_idx" ON "pedidos"("estado");

-- CreateIndex
CREATE INDEX "pedidos_fecha_pedido_idx" ON "pedidos"("fecha_pedido");

-- CreateIndex
CREATE INDEX "detalle_pedido_id_pedido_idx" ON "detalle_pedido"("id_pedido");

-- CreateIndex
CREATE INDEX "detalle_pedido_id_producto_idx" ON "detalle_pedido"("id_producto");

-- AddForeignKey
ALTER TABLE "productos" ADD CONSTRAINT "productos_id_categoria_fkey" FOREIGN KEY ("id_categoria") REFERENCES "categorias"("id_categoria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones_voz" ADD CONSTRAINT "sesiones_voz_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "clientes"("id_cliente") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "clientes"("id_cliente") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_id_sesion_voz_fkey" FOREIGN KEY ("id_sesion_voz") REFERENCES "sesiones_voz"("id_sesion") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "detalle_pedido_id_pedido_fkey" FOREIGN KEY ("id_pedido") REFERENCES "pedidos"("id_pedido") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "detalle_pedido_id_producto_fkey" FOREIGN KEY ("id_producto") REFERENCES "productos"("id_producto") ON DELETE RESTRICT ON UPDATE CASCADE;
