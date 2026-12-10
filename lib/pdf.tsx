import { Document, Image, Page, Text, View, StyleSheet, pdf } from "@react-pdf/renderer";
import type { Anamnese } from "./types";

const C = { olive: "#5C70BF", line: "#ECE6EA", taupe: "#6E6860", carbon: "#1E1E24", bg: "#FDFBFC", rose: "#E2ABB7" };
const PRO = "Luana Araújo — Psicóloga | CRP 20/13247";

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 44, fontSize: 9.5, fontFamily: "Helvetica", color: C.carbon, backgroundColor: "#FFFFFF" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderBottomWidth: 1.5, borderBottomColor: C.rose, paddingBottom: 12, marginBottom: 20 },
  logo: { height: 52, width: 56, objectFit: "contain", marginRight: 12 },
  clinic: { fontSize: 16, fontFamily: "Helvetica-Bold", color: C.olive },
  sub: { fontSize: 9, color: C.taupe, marginTop: 3 },
  date: { fontSize: 8.5, color: C.taupe, textAlign: "right" },
  block: { borderWidth: 0.75, borderColor: C.line, borderRadius: 4, padding: 12, marginBottom: 12 },
  blockTitle: { fontSize: 10.5, fontFamily: "Helvetica-Bold", color: C.olive, marginBottom: 8, paddingBottom: 5, borderBottomWidth: 0.5, borderBottomColor: C.rose },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "50%", marginBottom: 7, paddingRight: 10 },
  full: { width: "100%", marginBottom: 7 },
  label: { fontSize: 7.5, color: C.taupe, marginBottom: 1.5 },
  value: { fontSize: 9.5, lineHeight: 1.35 },
  sig: { flexDirection: "row", justifyContent: "space-between", marginTop: 46 },
  sigBox: { width: "45%", borderTopWidth: 0.75, borderTopColor: C.carbon, paddingTop: 5, textAlign: "center", fontSize: 8.5, color: C.taupe },
  foot: { position: "absolute", bottom: 26, left: 44, right: 44, fontSize: 7.5, color: C.taupe, textAlign: "center" },
});

const dash = (v?: string) => (v && v.trim() ? v : "—");

function Item({ label, value, full }: { label: string; value?: string; full?: boolean }) {
  return (
    <View style={full ? s.full : s.cell} wrap={false}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.value}>{dash(value)}</Text>
    </View>
  );
}

function FichaDoc({ a, clinic, logo }: { a: Anamnese; clinic: string; logo: string }) {
  const emissao = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
  const cadastro = new Date(a.created_at).toLocaleDateString("pt-BR");
  const end = [a.endereco, a.numero && `nº ${a.numero}`, a.complemento].filter(Boolean).join(", ");
  return (
    <Document title={`Ficha de Anamnese - ${a.nome}`} author={clinic}>
      <Page size="A4" style={s.page}>
        <View style={s.head} fixed>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Image src={logo} style={s.logo} />
            <View>
              <Text style={s.clinic}>Luana Araújo — Psicóloga</Text>
              <Text style={s.sub}>CRP 20/13247 · Ficha de cadastro e anamnese</Text>
            </View>
          </View>
          <View>
            <Text style={s.date}>Emitida em {emissao}</Text>
            <Text style={s.date}>Cadastro em {cadastro}</Text>
          </View>
        </View>

        <View style={s.block}>
          <Text style={s.blockTitle}>Dados pessoais</Text>
          <View style={s.grid}>
            <Item full label="Nome completo" value={a.nome} />
            <Item label="E-mail" value={a.email} />
            <Item label="Celular / WhatsApp" value={a.celular} />
            <Item label="Data de nascimento" value={a.nascimento} />
            <Item label="Gênero" value={a.genero} />
            <Item label="CPF" value={a.cpf} />
            <Item label="RG" value={a.rg} />
            <Item label="Naturalidade" value={a.naturalidade} />
            <Item label="Escolaridade" value={a.escolaridade} />
            <Item label="Profissão" value={a.profissao} />
            <Item label="Onde nos conheceu" value={a.origem} />
          </View>
        </View>

        <View style={s.block}>
          <Text style={s.blockTitle}>Endereço</Text>
          <View style={s.grid}>
            <Item full label="Logradouro" value={end} />
            <Item label="Bairro" value={a.bairro} />
            <Item label="CEP" value={a.cep} />
            <Item label="Cidade / UF" value={[a.cidade, a.estado].filter(Boolean).join(" / ")} />
            <Item label="País" value={a.pais} />
          </View>
        </View>

        <View style={s.block}>
          <Text style={s.blockTitle}>Contato de emergência e responsável</Text>
          <View style={s.grid}>
            <Item label="Parente" value={a.parente_nome} />
            <Item label="Telefone do parente" value={a.parente_telefone} />
            <Item label="Responsável legal" value={a.responsavel_nome} />
            <Item label="CPF do responsável" value={a.responsavel_cpf} />
          </View>
        </View>

        <View style={s.block}>
          <Text style={s.blockTitle}>Resumo da anamnese</Text>
          <View style={s.grid}>
            <Item full label="Motivo principal da consulta" value={a.motivo} />
            <Item label="Acompanhamento anterior" value={a.acompanhamento_anterior === "Sim" ? `Sim — ${dash(a.acompanhamento_qual)}` : "Não"} />
            <Item label="Medicação contínua ou alergia" value={a.medicacao_alergia === "Sim" ? `Sim — ${dash(a.medicacao_quais)}` : "Não"} />
            <Item full label="Observações de saúde" value={a.observacoes} />
          </View>
        </View>

        <View style={s.sig} wrap={false}>
          <Text style={s.sigBox}>Assinatura do paciente</Text>
          <Text style={s.sigBox}>Assinatura do profissional</Text>
        </View>

        <Text style={s.foot} fixed render={({ pageNumber, totalPages }) => `${clinic} · Documento confidencial · Página ${pageNumber} de ${totalPages}`} />
      </Page>
    </Document>
  );
}

export async function downloadFichaPdf(a: Anamnese) {
  const logo = `${window.location.origin}/logo.png`;
  const blob = await pdf(<FichaDoc a={a} clinic={PRO} logo={logo} />).toBlob();
  const nome = a.nome.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "Paciente";
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Ficha-Anamnese-${nome}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
