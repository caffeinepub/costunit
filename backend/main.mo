import Time "mo:core/Time";
import List "mo:core/List";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";



actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  type RdspHistory = {
    equation : Text;
    timestamp : Time.Time;
  };

  type UserProfile = {
    name : Text;
  };

  let equationHistoryList = List.empty<(Principal, RdspHistory)>();
  let userProfiles = List.empty<(Principal, UserProfile)>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can get profiles");
    };
    var result : ?UserProfile = null;
    for ((p, profile) in userProfiles.toArray().vals()) {
      if (p == caller) {
        result := ?profile;
      };
    };
    result;
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    var result : ?UserProfile = null;
    for ((p, profile) in userProfiles.toArray().vals()) {
      if (p == user) {
        result := ?profile;
      };
    };
    result;
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    let filtered = List.fromArray<(Principal, UserProfile)>(
      userProfiles.toArray().filter(func(entry : (Principal, UserProfile)) : Bool {
        entry.0 != caller;
      })
    );
    userProfiles.clear();
    for (entry in filtered.toArray().vals()) {
      userProfiles.add(entry);
    };
    userProfiles.add((caller, profile));
  };

  public shared ({ caller }) func saveGraphedEquation(equation : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save graphed equations");
    };
    equationHistoryList.add(
      (caller, { equation; timestamp = Time.now() }),
    );
  };

  public query ({ caller }) func getEquationHistory() : async [RdspHistory] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can retrieve equation history");
    };
    equationHistoryList.toArray().filter(
      func(historyElement : (Principal, RdspHistory)) : Bool {
        historyElement.0 == caller;
      }
    ).map(func(historyElement : (Principal, RdspHistory)) : RdspHistory { historyElement.1 });
  };
};
