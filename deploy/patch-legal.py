NL = chr(10)

ADD = (
    "OPERATOR_NAME=Широбоков Дмитрий Алексеевич" + NL
    + "OPERATOR_STATUS=самозанятый (налог на профессиональный доход)" + NL
    + "OPERATOR_INN=183405353003" + NL
    + "OPERATOR_ADDRESS=426060, Удмуртская Республика, г. Ижевск, ул. 9 Января, д. 167, отделение связи № 426060" + NL
    + "OPERATOR_EMAIL=jobino.report@mail.ru" + NL
    + "OPERATOR_PHONE=89124421722" + NL
    + "POLICY_DATE=7 декабря 2026 года" + NL
)

compose = "/opt/jobino/docker-compose.yml"
s = open(compose, encoding="utf-8").read()
block = (
    "      OPERATOR_NAME: ${OPERATOR_NAME}" + NL
    + "      OPERATOR_STATUS: ${OPERATOR_STATUS}" + NL
    + "      OPERATOR_INN: ${OPERATOR_INN}" + NL
    + "      OPERATOR_ADDRESS: ${OPERATOR_ADDRESS}" + NL
    + "      OPERATOR_EMAIL: ${OPERATOR_EMAIL}" + NL
    + "      OPERATOR_PHONE: ${OPERATOR_PHONE}" + NL
    + "      POLICY_DATE: ${POLICY_DATE}" + NL
)
if "OPERATOR_NAME" not in s:
    s = s.replace("      ADMIN_USER: ${ADMIN_USER}", block + "      ADMIN_USER: ${ADMIN_USER}", 1)
    open(compose, "w", encoding="utf-8").write(s)
    print("compose patched")
else:
    print("compose already")

env_path = "/opt/jobino/.env"
env = open(env_path, encoding="utf-8").read()
if "OPERATOR_NAME" not in env:
    with open(env_path, "a", encoding="utf-8") as f:
        f.write(NL + "# --- Владелец / оператор ПД ---" + NL + ADD)
    print("env updated")
else:
    print("env already")
