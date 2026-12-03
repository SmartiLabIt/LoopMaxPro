// LoopMaxPro - Zappy 1: one relay with a name and schedules.
// The same free module is used by the private SmartiLab product, which adds its bridge at build time.
#include "hal/api/memory.h"
#include "sdk/module.h"
#include "sdk/pin_bank.h"
#include "sdk/pin_schedule.h"
#include "services/storage/storage_service.h"

// Parameters of the build: custom_lmp_modules = zappy1:pins=22.
#ifndef LMP_ZAPPY1_PINS
#define LMP_ZAPPY1_PINS {-1}
#endif

namespace {

constexpr uint8_t kChannels = 1;

// Up to its version 1.0.0 the module was named zappy1ch, and its settings (the name of the line,
// its schedules, the restore after a power loss) are in the file of that name. The first start
// with the new name takes them, before the system reads the file of the module. The old file
// stays where it is: a firmware that goes back still finds it.
constexpr const char* kFormerFile = "/cfg/m/zappy1ch.json";
constexpr const char* kFile = "/cfg/m/zappy1.json";

void takeFormerSettings(lmp::sdk::ModuleContext& c) {
  lmp::IStorage* storage = c.storage;
  if (!storage || storage->exists(kFile) || !storage->exists(kFormerFile)) return;
  char* text = static_cast<char*>(lmp::hal::allocLarge(LMP_MODULE_CFG_MAX));
  if (!text) {
    LMP_LOGW(c.log, "no memory to take the settings of %s", kFormerFile);
    return;
  }
  size_t length = 0;
  lmp::Status s = storage->readFile(kFormerFile, text, LMP_MODULE_CFG_MAX, length);
  if (s == lmp::Status::Ok) s = storage->writeFile(kFile, lmp::StringView(text, length));
  lmp::hal::freeLarge(text);
  if (s == lmp::Status::Ok) {
    LMP_LOGI(c.log, "settings taken from %s", kFormerFile);
  } else {
    LMP_LOGW(c.log, "settings of %s not taken (%s)", kFormerFile, lmp::statusName(s));
  }
}

class Zappy1 final : public lmp::sdk::Module {
  LMP_MODULE("zappy1", "Zappy 1", "\xF0\x9F\x94\x8C", "1.0.1", lmp::sdk::ModuleKind::Hardware, 50)

 public:
  lmp::Status onInit(lmp::sdk::ModuleContext& c) override {
    static const int given[kChannels] = LMP_ZAPPY1_PINS;
    static uint8_t map[kChannels];
    for (uint8_t i = 0; i < kChannels; ++i) {
      if (given[i] < 0) {
        LMP_LOGE(c.log, "no pin for line %u on this board: give it in the build, zappy1:pins=pin", i + 1);
        return lmp::Status::Invalid;
      }
      map[i] = static_cast<uint8_t>(given[i]);
    }
    takeFormerSettings(c);
    LMP_TRY(pins_.declare(c, map, lmp::hal::PinMode::Output, "Line %u"));
    // For a home system, and the voice assistants behind it, the line is a socket.
    pins_.kind("outlet");
    LMP_TRY(use(pins_));
    return use(schedules_);
  }

 private:
  lmp::sdk::PinBank<kChannels> pins_;
  lmp::sdk::PinSchedule<kChannels> schedules_{pins_};
};

}  // namespace

LMP_REGISTER_MODULE(zappy1, Zappy1)
