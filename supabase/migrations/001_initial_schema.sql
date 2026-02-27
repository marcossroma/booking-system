-- =============================================
-- SISTEMA DE RESERVAS - SCHEMA INICIAL
-- =============================================

-- Habilitar extensão UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- TABELA: resources (Recursos reserváveis)
-- =============================================
CREATE TABLE resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  type VARCHAR(100) NOT NULL, -- sala, quadra, mesa, etc.
  capacity INTEGER DEFAULT 1,
  location VARCHAR(255),
  image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABELA: reservations (Reservas)
-- =============================================
CREATE TABLE reservations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  version INTEGER DEFAULT 1, -- Para controle de concorrência otimista
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Garantir que end_time > start_time
  CONSTRAINT valid_time_range CHECK (end_time > start_time)
);

-- =============================================
-- TABELA: profiles (Perfis de usuário)
-- =============================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255),
  full_name VARCHAR(255),
  avatar_url TEXT,
  role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ÍNDICES
-- =============================================
CREATE INDEX idx_reservations_resource ON reservations(resource_id);
CREATE INDEX idx_reservations_user ON reservations(user_id);
CREATE INDEX idx_reservations_time ON reservations(start_time, end_time);
CREATE INDEX idx_reservations_status ON reservations(status);
CREATE INDEX idx_resources_type ON resources(type);
CREATE INDEX idx_resources_active ON resources(is_active);

-- =============================================
-- FUNÇÃO: Verificar conflito de reservas
-- =============================================
CREATE OR REPLACE FUNCTION check_reservation_conflict()
RETURNS TRIGGER AS $$
BEGIN
  -- Verificar se há conflito de horário para o mesmo recurso
  IF EXISTS (
    SELECT 1 FROM reservations
    WHERE resource_id = NEW.resource_id
      AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND status != 'cancelled'
      AND (
        (NEW.start_time >= start_time AND NEW.start_time < end_time)
        OR (NEW.end_time > start_time AND NEW.end_time <= end_time)
        OR (NEW.start_time <= start_time AND NEW.end_time >= end_time)
      )
  ) THEN
    RAISE EXCEPTION 'Conflito de horário: já existe uma reserva para este recurso neste período';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- FUNÇÃO: Controle de concorrência otimista
-- =============================================
CREATE OR REPLACE FUNCTION check_optimistic_lock()
RETURNS TRIGGER AS $$
BEGIN
  -- Se estiver atualizando, verificar versão
  IF TG_OP = 'UPDATE' THEN
    IF OLD.version != NEW.version - 1 THEN
      RAISE EXCEPTION 'Conflito de concorrência: a reserva foi modificada por outro usuário';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- FUNÇÃO: Atualizar updated_at automaticamente
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- FUNÇÃO: Criar perfil automaticamente
-- =============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- TRIGGERS
-- =============================================

-- Trigger para verificar conflitos antes de inserir/atualizar reserva
CREATE TRIGGER trg_check_reservation_conflict
  BEFORE INSERT OR UPDATE ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION check_reservation_conflict();

-- Trigger para controle de concorrência
CREATE TRIGGER trg_check_optimistic_lock
  BEFORE UPDATE ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION check_optimistic_lock();

-- Triggers para updated_at
CREATE TRIGGER trg_resources_updated_at
  BEFORE UPDATE ON resources
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_reservations_updated_at
  BEFORE UPDATE ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Trigger para criar perfil quando usuário se registra
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

-- Habilitar RLS
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Políticas para resources (todos podem ver, apenas admin pode modificar)
CREATE POLICY "Resources visíveis para todos autenticados"
  ON resources FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admin pode gerenciar resources"
  ON resources FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Políticas para reservations
CREATE POLICY "Usuários podem ver todas as reservas"
  ON reservations FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Usuários podem criar reservas"
  ON reservations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar suas próprias reservas"
  ON reservations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem cancelar suas próprias reservas"
  ON reservations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Políticas para profiles
CREATE POLICY "Usuários podem ver todos os perfis"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Usuários podem atualizar seu próprio perfil"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- =============================================
-- HABILITAR REALTIME
-- =============================================
ALTER PUBLICATION supabase_realtime ADD TABLE reservations;
ALTER PUBLICATION supabase_realtime ADD TABLE resources;

-- =============================================
-- DADOS INICIAIS (recursos de exemplo)
-- =============================================
INSERT INTO resources (name, description, type, capacity, location) VALUES
  ('Sala de Reunião A', 'Sala ampla com projetor e quadro branco', 'sala', 10, 'Bloco A - 1º andar'),
  ('Sala de Reunião B', 'Sala pequena para reuniões rápidas', 'sala', 4, 'Bloco A - 1º andar'),
  ('Sala de Conferência', 'Sala grande com videoconferência', 'sala', 20, 'Bloco B - Térreo'),
  ('Quadra Poliesportiva', 'Quadra coberta para diversos esportes', 'quadra', 20, 'Área externa'),
  ('Churrasqueira 1', 'Área de churrasco com mesas', 'area_lazer', 15, 'Área de lazer'),
  ('Auditório', 'Auditório principal com 100 lugares', 'auditorio', 100, 'Bloco C');
