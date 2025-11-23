--
-- PostgreSQL database dump
--

\restrict JgW3cEd5vjk8u2hlCicTEiTEkOirXmZPMI84uQvMfxhw2cIbIUK1IAQWZN56vvN

-- Dumped from database version 18.0
-- Dumped by pg_dump version 18.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: actualizar_precio_material(integer, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.actualizar_precio_material(p_id_material integer, p_nuevo_precio numeric) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
    INSERT INTO precio_material (id_material, precio)
    VALUES (p_id_material, p_nuevo_precio);
END;
$$;


ALTER FUNCTION public.actualizar_precio_material(p_id_material integer, p_nuevo_precio numeric) OWNER TO postgres;

--
-- Name: agregar_material_pedido(integer, integer, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.agregar_material_pedido(p_id_pedido integer, p_id_material integer, p_cantidad numeric) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_precio_unitario DECIMAL;
    v_subtotal DECIMAL;
BEGIN
    -- Obtener el precio ACTUAL del material
    v_precio_unitario := obtener_precio_actual(p_id_material);
    v_subtotal := p_cantidad * v_precio_unitario;
    
    INSERT INTO detalle_pedido (id_pedido, id_material, cantidad, precio_unitario, subtotal)
    VALUES (p_id_pedido, p_id_material, p_cantidad, v_precio_unitario, v_subtotal);
END;
$$;


ALTER FUNCTION public.agregar_material_pedido(p_id_pedido integer, p_id_material integer, p_cantidad numeric) OWNER TO postgres;

--
-- Name: cambiar_precio_material(integer, numeric); Type: PROCEDURE; Schema: public; Owner: postgres
--

CREATE PROCEDURE public.cambiar_precio_material(IN p_id_material integer, IN p_nuevo_precio numeric)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Solo insertamos nuevo precio, no cambiamos estados anteriores
    INSERT INTO precio_material (id_material, precio)
    VALUES (p_id_material, p_nuevo_precio);
END;
$$;


ALTER PROCEDURE public.cambiar_precio_material(IN p_id_material integer, IN p_nuevo_precio numeric) OWNER TO postgres;

--
-- Name: crear_pedido(timestamp without time zone, character varying, character varying, character varying, character varying, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.crear_pedido(p_fecha_retiro timestamp without time zone, p_nombre_persona character varying, p_ciudad character varying, p_calle character varying, p_altura character varying, p_observaciones text DEFAULT NULL::text) RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
    nuevo_id INTEGER;
BEGIN
    INSERT INTO pedido (fecha_retiro, nombre_persona, ciudad, calle, altura, observaciones)
    VALUES (p_fecha_retiro, p_nombre_persona, p_ciudad, p_calle, p_altura, p_observaciones)
    RETURNING id_pedido INTO nuevo_id;
    
    RETURN nuevo_id;
END;
$$;


ALTER FUNCTION public.crear_pedido(p_fecha_retiro timestamp without time zone, p_nombre_persona character varying, p_ciudad character varying, p_calle character varying, p_altura character varying, p_observaciones text) OWNER TO postgres;

--
-- Name: obtener_precio_actual(integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.obtener_precio_actual(id_material_param integer) RETURNS numeric
    LANGUAGE plpgsql
    AS $$
DECLARE
    precio_actual DECIMAL;
BEGIN
    SELECT precio INTO precio_actual
    FROM precio_material
    WHERE id_material = id_material_param
    AND estado = 'Activo'
    ORDER BY fecha_actualizacion DESC
    LIMIT 1;
    
    RETURN COALESCE(precio_actual, 0);
END;
$$;


ALTER FUNCTION public.obtener_precio_actual(id_material_param integer) OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: categoria; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categoria (
    id_categoria integer NOT NULL,
    nombre character varying(50) NOT NULL,
    descripcion text,
    estado character varying(20) DEFAULT 'Activo'::character varying
);


ALTER TABLE public.categoria OWNER TO postgres;

--
-- Name: TABLE categoria; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.categoria IS 'Almacena las categor¡as de materiales (Ferrosos y No Ferrosos)';


--
-- Name: categoria_id_categoria_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.categoria_id_categoria_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.categoria_id_categoria_seq OWNER TO postgres;

--
-- Name: categoria_id_categoria_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.categoria_id_categoria_seq OWNED BY public.categoria.id_categoria;


--
-- Name: detalle_pedido; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.detalle_pedido (
    id_detalle integer NOT NULL,
    id_pedido integer NOT NULL,
    id_material integer NOT NULL,
    cantidad numeric(15,2),
    precio_unitario numeric(15,2),
    subtotal numeric(15,2),
    comentarios text
);


ALTER TABLE public.detalle_pedido OWNER TO postgres;

--
-- Name: TABLE detalle_pedido; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.detalle_pedido IS 'Detalle de los materiales incluidos en cada pedido (guarda precio del momento)';


--
-- Name: COLUMN detalle_pedido.precio_unitario; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.detalle_pedido.precio_unitario IS 'Precio al momento de crear el pedido, no cambia';


--
-- Name: detalle_pedido_id_detalle_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.detalle_pedido_id_detalle_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.detalle_pedido_id_detalle_seq OWNER TO postgres;

--
-- Name: detalle_pedido_id_detalle_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.detalle_pedido_id_detalle_seq OWNED BY public.detalle_pedido.id_detalle;


--
-- Name: material; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.material (
    id_material integer NOT NULL,
    codigo character varying(20) NOT NULL,
    nombre character varying(100) NOT NULL,
    id_categoria integer NOT NULL,
    unidad_medida character varying(20) DEFAULT 'kg'::character varying NOT NULL,
    estado character varying(20) DEFAULT 'Activo'::character varying
);


ALTER TABLE public.material OWNER TO postgres;

--
-- Name: TABLE material; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.material IS 'Almacena todos los materiales que se compran, con su unidad de medida';


--
-- Name: material_id_material_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.material_id_material_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.material_id_material_seq OWNER TO postgres;

--
-- Name: material_id_material_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.material_id_material_seq OWNED BY public.material.id_material;


--
-- Name: pedido; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.pedido (
    id_pedido integer NOT NULL,
    fecha_creacion timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    fecha_retiro timestamp without time zone,
    nombre_persona character varying(100),
    ciudad character varying(100),
    calle character varying(150),
    altura character varying(20),
    estado character varying(20) DEFAULT 'Pendiente'::character varying,
    observaciones text,
    telefono character varying(20)
);


ALTER TABLE public.pedido OWNER TO postgres;

--
-- Name: TABLE pedido; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.pedido IS 'Registro de pedidos de compra de materiales';


--
-- Name: pedido_id_pedido_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.pedido_id_pedido_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.pedido_id_pedido_seq OWNER TO postgres;

--
-- Name: pedido_id_pedido_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.pedido_id_pedido_seq OWNED BY public.pedido.id_pedido;


--
-- Name: precio_material; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.precio_material (
    id_precio integer NOT NULL,
    id_material integer NOT NULL,
    precio numeric(10,2) NOT NULL,
    fecha_actualizacion timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    estado character varying(20) DEFAULT 'Activo'::character varying
);


ALTER TABLE public.precio_material OWNER TO postgres;

--
-- Name: TABLE precio_material; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.precio_material IS 'Hist¢rico de precios de los materiales, se actualiza constantemente';


--
-- Name: COLUMN precio_material.fecha_actualizacion; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.precio_material.fecha_actualizacion IS 'Fecha y hora exacta de la actualizaci¢n del precio';


--
-- Name: precio_material_id_precio_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.precio_material_id_precio_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.precio_material_id_precio_seq OWNER TO postgres;

--
-- Name: precio_material_id_precio_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.precio_material_id_precio_seq OWNED BY public.precio_material.id_precio;


--
-- Name: vista_materiales_precios; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_materiales_precios AS
 SELECT m.id_material,
    m.codigo,
    m.nombre,
    c.nombre AS categoria,
    m.unidad_medida,
    pm.precio AS precio_actual,
    pm.fecha_actualizacion
   FROM ((public.material m
     JOIN public.categoria c ON ((m.id_categoria = c.id_categoria)))
     JOIN public.precio_material pm ON ((m.id_material = pm.id_material)))
  WHERE (((pm.estado)::text = 'Activo'::text) AND (pm.fecha_actualizacion = ( SELECT max(precio_material.fecha_actualizacion) AS max
           FROM public.precio_material
          WHERE ((precio_material.id_material = m.id_material) AND ((precio_material.estado)::text = 'Activo'::text)))));


ALTER VIEW public.vista_materiales_precios OWNER TO postgres;

--
-- Name: vista_pedidos_completos; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_pedidos_completos AS
SELECT
    NULL::integer AS id_pedido,
    NULL::timestamp without time zone AS fecha_creacion,
    NULL::timestamp without time zone AS fecha_retiro,
    NULL::character varying(100) AS nombre_persona,
    NULL::character varying(100) AS ciudad,
    NULL::character varying(150) AS calle,
    NULL::character varying(20) AS altura,
    NULL::character varying(20) AS estado,
    NULL::text AS observaciones,
    NULL::bigint AS cantidad_materiales,
    NULL::numeric AS total_pedido;


ALTER VIEW public.vista_pedidos_completos OWNER TO postgres;

--
-- Name: categoria id_categoria; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categoria ALTER COLUMN id_categoria SET DEFAULT nextval('public.categoria_id_categoria_seq'::regclass);


--
-- Name: detalle_pedido id_detalle; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_pedido ALTER COLUMN id_detalle SET DEFAULT nextval('public.detalle_pedido_id_detalle_seq'::regclass);


--
-- Name: material id_material; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.material ALTER COLUMN id_material SET DEFAULT nextval('public.material_id_material_seq'::regclass);


--
-- Name: pedido id_pedido; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pedido ALTER COLUMN id_pedido SET DEFAULT nextval('public.pedido_id_pedido_seq'::regclass);


--
-- Name: precio_material id_precio; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.precio_material ALTER COLUMN id_precio SET DEFAULT nextval('public.precio_material_id_precio_seq'::regclass);


--
-- Data for Name: categoria; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.categoria (id_categoria, nombre, descripcion, estado) FROM stdin;
1	Ferroso	Materiales que contienen hierro	Activo
2	No Ferroso	Materiales sin contenido de hierro	Activo
\.


--
-- Data for Name: detalle_pedido; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.detalle_pedido (id_detalle, id_pedido, id_material, cantidad, precio_unitario, subtotal, comentarios) FROM stdin;
54	31	1	540.00	1111111.00	599999940.00	
55	31	2	540.00	4444444.00	2399999760.00	
56	31	3	9999.00	3800.00	37996200.00	
57	31	4	555.00	4200.00	2331000.00	
58	31	5	77.00	0.00	0.00	
59	31	6	7222.00	22000.00	158884000.00	
60	31	7	22.00	585555.00	12882210.00	
61	32	1	540.00	1111111.00	599999940.00	tengo acerito bolo
62	32	2	540.00	4444444.00	2399999760.00	tengo hierritop
63	32	3	9999.00	3800.00	37996200.00	tengo aluminito
64	32	4	555.00	4200.00	2331000.00	
65	32	5	77.00	0.00	0.00	
66	32	6	7222.00	22000.00	158884000.00	
67	32	7	22.00	585555.00	12882210.00	
\.


--
-- Data for Name: material; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.material (id_material, codigo, nombre, id_categoria, unidad_medida, estado) FROM stdin;
1	AC001	Acero	1	kg	Activo
2	HI001	Hierro	1	kg	Activo
3	AL001	Aluminio Carter	2	kg	Activo
4	AL002	Aluminio Perfil	2	kg	Activo
5	AL003	Aluminio Segunda	2	kg	Activo
6	AN001	Antimonio	2	kg	Activo
7	BA001	Bateria	2	kg	Activo
8	BR001	Bronce	2	kg	Activo
9	CO001	Cobre	2	kg	Activo
10	ES001	Esta¤ado	2	kg	Activo
11	PL001	Plomo	2	kg	Activo
12	CA001	Carton	2	kg	Activo
13	BA002	Bateria c/a	2	unidad	Activo
14	BA003	Bateria c/gel	2	unidad	Activo
15	BA004	Bateria Moto	2	unidad	Activo
16	BO001	Bocha	2	unidad	Activo
17	RA001	Radiador Aluminio c/Cobre	2	unidad	Activo
18	RA002	Radiadores Bronce	2	unidad	Activo
\.


--
-- Data for Name: pedido; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.pedido (id_pedido, fecha_creacion, fecha_retiro, nombre_persona, ciudad, calle, altura, estado, observaciones, telefono) FROM stdin;
31	2025-10-30 16:53:20.470649	2025-10-24 16:52:00	juan perez	cosquin	los chañares	54564	Pendiente	hola wuacho estoy en mi casa	35411315465
32	2025-10-30 16:55:08.784944	\N	juan perez	cosquin	los chañares	54564	Pendiente	\N	35411315465
\.


--
-- Data for Name: precio_material; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.precio_material (id_precio, id_material, precio, fecha_actualizacion, estado) FROM stdin;
1	1	2100.00	2025-10-21 13:21:48.485658	Activo
2	2	1800.00	2025-10-21 13:21:48.485658	Activo
3	3	3800.00	2025-10-21 13:21:48.485658	Activo
4	4	4200.00	2025-10-21 13:21:48.485658	Activo
5	5	3200.00	2025-10-21 13:21:48.485658	Activo
6	6	22000.00	2025-10-21 13:21:48.485658	Activo
7	7	2800.00	2025-10-21 13:21:48.485658	Activo
8	8	18500.00	2025-10-21 13:21:48.485658	Activo
9	9	9000.00	2025-10-21 13:21:48.485658	Activo
10	10	14500.00	2025-10-21 13:21:48.485658	Activo
11	11	7500.00	2025-10-21 13:21:48.485658	Activo
12	12	850.00	2025-10-21 13:21:48.485658	Activo
13	13	3500.00	2025-10-21 13:21:48.485658	Activo
14	14	4200.00	2025-10-21 13:21:48.485658	Activo
15	15	2200.00	2025-10-21 13:21:48.485658	Activo
16	16	5200.00	2025-10-21 13:21:48.485658	Activo
17	17	8200.00	2025-10-21 13:21:48.485658	Activo
18	18	16800.00	2025-10-21 13:21:48.485658	Activo
19	1	99.00	2025-10-21 13:30:16.838767	Activo
20	1	99.00	2025-10-21 13:40:44.704643	Activo
21	2	555.00	2025-10-21 13:40:51.510886	Activo
22	1	8888.00	2025-10-29 09:36:14.198622	Activo
23	1	1111111.00	2025-10-30 08:33:22.324358	Activo
24	2	999999.00	2025-10-30 08:33:51.647411	Activo
25	10	9999.00	2025-10-30 08:34:49.458227	Activo
26	12	8888.00	2025-10-30 08:34:58.186597	Activo
27	7	585555.00	2025-10-30 08:35:05.479991	Activo
28	5	0.00	2025-10-30 08:35:13.174705	Activo
29	9	222222.00	2025-10-30 08:35:51.991047	Activo
30	9	7000.00	2025-10-30 08:36:09.245516	Activo
31	9	4000.00	2025-10-30 08:36:21.172699	Activo
32	2	4444444.00	2025-10-30 11:32:31.986834	Activo
\.


--
-- Name: categoria_id_categoria_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.categoria_id_categoria_seq', 2, true);


--
-- Name: detalle_pedido_id_detalle_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.detalle_pedido_id_detalle_seq', 67, true);


--
-- Name: material_id_material_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.material_id_material_seq', 18, true);


--
-- Name: pedido_id_pedido_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.pedido_id_pedido_seq', 32, true);


--
-- Name: precio_material_id_precio_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.precio_material_id_precio_seq', 32, true);


--
-- Name: categoria categoria_nombre_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categoria
    ADD CONSTRAINT categoria_nombre_key UNIQUE (nombre);


--
-- Name: categoria categoria_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categoria
    ADD CONSTRAINT categoria_pkey PRIMARY KEY (id_categoria);


--
-- Name: detalle_pedido detalle_pedido_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_pedido
    ADD CONSTRAINT detalle_pedido_pkey PRIMARY KEY (id_detalle);


--
-- Name: material material_codigo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.material
    ADD CONSTRAINT material_codigo_key UNIQUE (codigo);


--
-- Name: material material_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.material
    ADD CONSTRAINT material_pkey PRIMARY KEY (id_material);


--
-- Name: pedido pedido_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pedido
    ADD CONSTRAINT pedido_pkey PRIMARY KEY (id_pedido);


--
-- Name: precio_material precio_material_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.precio_material
    ADD CONSTRAINT precio_material_pkey PRIMARY KEY (id_precio);


--
-- Name: idx_detalle_pedido_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detalle_pedido_id ON public.detalle_pedido USING btree (id_pedido);


--
-- Name: idx_pedido_estado; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pedido_estado ON public.pedido USING btree (estado);


--
-- Name: idx_pedido_fecha_retiro; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pedido_fecha_retiro ON public.pedido USING btree (fecha_retiro);


--
-- Name: idx_precio_material_id_fecha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_precio_material_id_fecha ON public.precio_material USING btree (id_material, fecha_actualizacion DESC);


--
-- Name: vista_pedidos_completos _RETURN; Type: RULE; Schema: public; Owner: postgres
--

CREATE OR REPLACE VIEW public.vista_pedidos_completos AS
 SELECT p.id_pedido,
    p.fecha_creacion,
    p.fecha_retiro,
    p.nombre_persona,
    p.ciudad,
    p.calle,
    p.altura,
    p.estado,
    p.observaciones,
    count(dp.id_detalle) AS cantidad_materiales,
    COALESCE(sum(dp.subtotal), (0)::numeric) AS total_pedido
   FROM (public.pedido p
     LEFT JOIN public.detalle_pedido dp ON ((p.id_pedido = dp.id_pedido)))
  GROUP BY p.id_pedido;


--
-- Name: detalle_pedido detalle_pedido_id_material_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_pedido
    ADD CONSTRAINT detalle_pedido_id_material_fkey FOREIGN KEY (id_material) REFERENCES public.material(id_material);


--
-- Name: detalle_pedido detalle_pedido_id_pedido_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detalle_pedido
    ADD CONSTRAINT detalle_pedido_id_pedido_fkey FOREIGN KEY (id_pedido) REFERENCES public.pedido(id_pedido) ON DELETE CASCADE;


--
-- Name: material material_id_categoria_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.material
    ADD CONSTRAINT material_id_categoria_fkey FOREIGN KEY (id_categoria) REFERENCES public.categoria(id_categoria);


--
-- Name: precio_material precio_material_id_material_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.precio_material
    ADD CONSTRAINT precio_material_id_material_fkey FOREIGN KEY (id_material) REFERENCES public.material(id_material);


--
-- PostgreSQL database dump complete
--

\unrestrict JgW3cEd5vjk8u2hlCicTEiTEkOirXmZPMI84uQvMfxhw2cIbIUK1IAQWZN56vvN

