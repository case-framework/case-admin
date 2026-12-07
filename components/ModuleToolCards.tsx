import ToolCard from "@/components/ToolCard";
import { getAccessibleModules } from "@/lib/modules";

/** Home-page cards for the modules in `extensions/registry.ts` that the current user may use. */
const ModuleToolCards = async () => {
    const modules = await getAccessibleModules();
    return modules.map((mod) => (
        <ToolCard
            key={mod.id}
            title={mod.title}
            description={mod.description}
            href={mod.href}
            icon={<mod.icon size="lg" />}
        />
    ));
}

export default ModuleToolCards;
